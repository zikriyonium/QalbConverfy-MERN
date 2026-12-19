import { cacheDelete, cacheGet, cacheSet } from "../../shared/redis.js"
import GoogleIdentity from "../../models/google-identity.model.js"
import User from "../../models/user.model.js"
import YouTubeConnection from "../../models/youtube-connection.model.js"
import YouTubeQuota from "../../models/youtube-quota.model.js"
import YouTubeVideo from "../../models/youtube-video.model.js"
import { decryptRefreshToken, encryptRefreshToken } from "../google/crypto.js"

const YOUTUBE_API_URL = "https://youtube.googleapis.com/youtube/v3"
const YOUTUBE_REVOKE_URL = "https://oauth2.googleapis.com/revoke"
const DAILY_QUOTA_LIMIT = 10000
const QUOTA_ALERT_THRESHOLD = 0.8
const VIDEO_CACHE_TTL_SECONDS = 60
const METADATA_TTL_MS = 30 * 24 * 60 * 60 * 1000
const YOUTUBE_API_KEYS = Object.freeze({
    publicMetadata: "YT_API_KEY_1",
    search: "YT_API_KEY_2",
    sync: "YT_API_KEY_3"
})

export class YouTubeServiceError extends Error {
    constructor(code, message, status = 503, retryAfter = null) {
        super(message)
        this.name = "YouTubeServiceError"
        this.code = code
        this.status = status
        this.retryAfter = retryAfter
    }
}

const secondsUntilQuotaReset = (now = new Date()) => {
    const timeZone = "America/Los_Angeles"
    const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
        hourCycle: "h23"
    })
    const getParts = (date) => Object.fromEntries(
        formatter.formatToParts(date)
            .filter((part) => part.type !== "literal")
            .map((part) => [part.type, Number(part.value)])
    )
    const localNow = getParts(now)
    const nextLocalMidnightAsUtc = Date.UTC(
        localNow.year,
        localNow.month - 1,
        localNow.day + 1
    )
    const offsetParts = getParts(new Date(nextLocalMidnightAsUtc))
    const offsetAtMidnight = Date.UTC(
        offsetParts.year,
        offsetParts.month - 1,
        offsetParts.day,
        offsetParts.hour,
        offsetParts.minute,
        offsetParts.second
    ) - nextLocalMidnightAsUtc
    const resetAt = nextLocalMidnightAsUtc - offsetAtMidnight
    return Math.max(1, Math.ceil((resetAt - now.getTime()) / 1000))
}

const recordQuotaUsage = async (keyName) => {
    const now = new Date()
    const day = now.toISOString().slice(0, 10)
    const expiresAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000)
    let quota
    try {
        quota = await YouTubeQuota.findOneAndUpdate(
            { day },
            {
                $inc: { units: 1 },
                $set: { lastKeyName: keyName },
                $setOnInsert: { expiresAt }
            },
            { upsert: true, returnDocument: "after", runValidators: true }
        )
    } catch (error) {
        if (error?.code !== 11000) throw error
        quota = await YouTubeQuota.findOneAndUpdate(
            { day },
            { $inc: { units: 1 }, $set: { lastKeyName: keyName } },
            { returnDocument: "after", runValidators: true }
        )
    }
    if (!quota) {
        throw new YouTubeServiceError("quota-counter-unavailable", "YouTube is temporarily unavailable")
    }

    if (quota.units >= DAILY_QUOTA_LIMIT * QUOTA_ALERT_THRESHOLD && !quota.alertSent) {
        const claimed = await YouTubeQuota.updateOne(
            { _id: quota._id, alertSent: false },
            { $set: { alertSent: true, alertSentAt: now } }
        )
        if (claimed.modifiedCount) {
            console.warn(JSON.stringify({
                level: "warn",
                event: "youtube-quota-threshold",
                lastKeyName: keyName,
                units: quota.units,
                dailyLimit: DAILY_QUOTA_LIMIT
            }))
        }
    }
    if (quota.units > DAILY_QUOTA_LIMIT) {
        throw new YouTubeServiceError(
            "quotaExceeded",
            "YouTube API quota is temporarily exhausted",
            429,
            secondsUntilQuotaReset(now)
        )
    }
}

export const getYouTubeApiKeyName = (operation) => YOUTUBE_API_KEYS[operation] || null

export const callYouTubeApi = async (operation, endpoint, params, accessToken) => {
    const keyName = getYouTubeApiKeyName(operation)
    const apiKey = keyName ? process.env[keyName] : null
    if (!keyName || !apiKey) {
        throw new YouTubeServiceError("configuration", "YouTube integration is not configured")
    }

    await recordQuotaUsage(keyName)
    const url = new URL(`${YOUTUBE_API_URL}/${endpoint}`)
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== "") {
            url.searchParams.set(key, String(value))
        }
    }
    url.searchParams.set("key", apiKey)

    let response
    try {
        response = await fetch(url, {
            headers: { authorization: `Bearer ${accessToken}` },
            signal: AbortSignal.timeout(10000)
        })
    } catch {
        throw new YouTubeServiceError("upstream-unavailable", "YouTube is temporarily unavailable")
    }

    let payload
    try {
        payload = await response.json()
    } catch {
        throw new YouTubeServiceError("upstream-invalid-response", "YouTube returned an invalid response")
    }

    if (!response.ok) {
        const reason = payload?.error?.errors?.[0]?.reason
        if (reason === "quotaExceeded" || payload?.error?.status === "RESOURCE_EXHAUSTED") {
            throw new YouTubeServiceError(
                "quotaExceeded",
                "YouTube API quota is temporarily exhausted",
                429,
                secondsUntilQuotaReset()
            )
        }
        if (response.status === 401 || response.status === 403) {
            throw new YouTubeServiceError("authorization-failed", "YouTube authorization needs attention", 403)
        }
        throw new YouTubeServiceError("upstream-error", "YouTube request could not be completed")
    }
    return payload
}

const getAccessToken = async (connection) => {
    let refreshToken
    try {
        refreshToken = decryptRefreshToken(connection.encryptedRefreshToken)
    } catch {
        throw new YouTubeServiceError("token-unavailable", "Reconnect your YouTube account", 401)
    }

    let response
    try {
        response = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                client_id: process.env.GOOGLE_CLIENT_ID || "",
                client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
                refresh_token: refreshToken,
                grant_type: "refresh_token"
            }),
            signal: AbortSignal.timeout(10000)
        })
    } catch {
        throw new YouTubeServiceError("token-refresh-failed", "Reconnect your YouTube account", 401)
    }
    if (!response.ok) {
        throw new YouTubeServiceError("token-refresh-failed", "Reconnect your YouTube account", 401)
    }

    const tokens = await response.json()
    if (typeof tokens.access_token !== "string" || !tokens.access_token) {
        throw new YouTubeServiceError("token-refresh-failed", "Reconnect your YouTube account", 401)
    }
    return tokens.access_token
}

const thumbnailFrom = (thumbnails = {}) => {
    const thumbnail = thumbnails.maxres || thumbnails.standard || thumbnails.high
        || thumbnails.medium || thumbnails.default
    return thumbnail?.url || ""
}

const shortDurationSeconds = (duration) => {
    const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration || "")
    if (!match) return null
    return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0)
}

const normalizeVideo = (video, channelId) => {
    const duration = video.contentDetails?.duration || ""
    const seconds = shortDurationSeconds(duration)
    const thumbnail = thumbnailFrom(video.snippet?.thumbnails)
    const thumbnailItems = Object.values(video.snippet?.thumbnails || {})
    const streamDimensions = (video.fileDetails?.videoStreams || [])
        .filter((stream) => Number(stream.width) > 0 && Number(stream.height) > 0)
    const portraitOrSquare = streamDimensions.length
        ? streamDimensions.some((stream) => Number(stream.width) <= Number(stream.height))
        : thumbnailItems.some((item) => Number(item.height) >= Number(item.width))

    return {
        videoId: video.id,
        channelId,
        title: String(video.snippet?.title || "Untitled video").slice(0, 100),
        description: String(video.snippet?.description || "").slice(0, 5000),
        thumbnailUrl: thumbnail,
        duration,
        publishedAt: video.snippet?.publishedAt ? new Date(video.snippet.publishedAt) : null,
        privacyStatus: "public",
        isShort: seconds !== null && seconds <= 180 && portraitOrSquare,
        expiresAt: new Date(Date.now() + METADATA_TTL_MS)
    }
}

const getChannel = async (accessToken) => {
    const payload = await callYouTubeApi(
        "sync",
        "channels",
        { part: "snippet,contentDetails", mine: true, maxResults: 1 },
        accessToken
    )
    const channel = payload.items?.[0]
    if (!channel?.id || !channel.contentDetails?.relatedPlaylists?.uploads) {
        throw new YouTubeServiceError("channel-not-found", "No YouTube channel was found for this Google account", 404)
    }
    return {
        channelId: channel.id,
        channelTitle: String(channel.snippet?.title || "YouTube channel").slice(0, 120),
        channelThumbnail: thumbnailFrom(channel.snippet?.thumbnails),
        uploadsPlaylistId: channel.contentDetails.relatedPlaylists.uploads
    }
}

const findVideoDetails = async (videoIds, accessToken, channelId, operation = "publicMetadata") => {
    if (!videoIds.length) return []
    const payload = await callYouTubeApi(
        operation,
        "videos",
        { part: "snippet,contentDetails,status,fileDetails", id: videoIds.join(",") },
        accessToken
    )
    return (payload.items || [])
        .filter((video) =>
            video.snippet?.channelId === channelId &&
            video.status?.privacyStatus === "public"
        )
        .map((video) => normalizeVideo(video, channelId))
}

const cacheKeyForVideos = (userId) => `youtube:imported:${userId}`

export const clearYouTubeVideoCache = async (userId) => {
    await cacheDelete(cacheKeyForVideos(userId))
}

export const getImportedYouTubeVideos = async (userId) => {
    const cacheKey = cacheKeyForVideos(userId)
    const cached = await cacheGet(cacheKey)
    const now = new Date()
    if (cached) {
        return cached
            .filter((video) => new Date(video.expiresAt) > now)
            .map((video) => ({
                videoId: video.videoId,
                title: video.title,
                description: video.description,
                thumbnailUrl: video.thumbnailUrl,
                duration: video.duration,
                publishedAt: video.publishedAt,
                isShort: Boolean(video.isShort)
            }))
    }

    const videos = await YouTubeVideo.find({
        userId,
        privacyStatus: "public",
        expiresAt: { $gt: now }
    })
        .select("videoId title description thumbnailUrl duration publishedAt isShort expiresAt")
        .sort({ publishedAt: -1, _id: -1 })
        .limit(200)
        .lean()
    const result = videos.map((video) => ({
        videoId: video.videoId,
        title: video.title,
        description: video.description,
        thumbnailUrl: video.thumbnailUrl,
        duration: video.duration,
        publishedAt: video.publishedAt,
        isShort: Boolean(video.isShort),
        expiresAt: video.expiresAt
    }))
    await cacheSet(cacheKey, result, VIDEO_CACHE_TTL_SECONDS)
    return result.map(({ expiresAt, ...video }) => video)
}

export const connectYouTubeChannel = async ({ userId, googleAccount, tokens }) => {
    const refreshToken = tokens.refresh_token
    if (typeof refreshToken !== "string" || !refreshToken) {
        throw new YouTubeServiceError(
            "refresh-token-missing",
            "Google did not provide a refresh token. Revoke this app in Google permissions and try again.",
            400
        )
    }

    const channel = await getChannel(tokens.access_token)
    const existingForUser = await YouTubeConnection.findOne({ userId })
        .select("+encryptedRefreshToken +googleSubject")
    if (existingForUser && existingForUser.channelId !== channel.channelId) {
        throw new YouTubeServiceError(
            "channel-already-connected",
            "Disconnect the current YouTube channel before connecting another",
            409
        )
    }
    const existingOwner = await YouTubeConnection.findOne({ channelId: channel.channelId }).select("userId")
    if (existingOwner && existingOwner.userId.toString() !== userId.toString()) {
        throw new YouTubeServiceError("channel-in-use", "This YouTube channel is already connected", 409)
    }

    const encryptedRefreshToken = encryptRefreshToken(refreshToken)
    await clearYouTubeVideoCache(userId)
    try {
        await YouTubeConnection.findOneAndUpdate(
            { userId },
            {
                $set: {
                    ...channel,
                    googleSubject: googleAccount.subject,
                    encryptedRefreshToken
                },
                $setOnInsert: { userId }
            },
            { upsert: true, returnDocument: "after", runValidators: true }
        )
    } catch (error) {
        if (error?.code === 11000) {
            throw new YouTubeServiceError("channel-in-use", "This YouTube channel is already connected", 409)
        }
        throw error
    }
    return channel
}

export const getYouTubeConnection = (userId, includeSecrets = false) => {
    const query = YouTubeConnection.findOne({ userId })
    return includeSecrets ? query.select("+encryptedRefreshToken +googleSubject") : query
}

export const previewYouTubeVideos = async (connection, pageToken) => {
    const accessToken = await getAccessToken(connection)
    const playlist = await callYouTubeApi(
        "sync",
        "playlistItems",
        {
            part: "snippet,contentDetails",
            playlistId: connection.uploadsPlaylistId,
            maxResults: 50,
            pageToken
        },
        accessToken
    )
    const videoIds = (playlist.items || [])
        .map((item) => item.contentDetails?.videoId)
        .filter((videoId) => typeof videoId === "string")
    const videos = await findVideoDetails(videoIds, accessToken, connection.channelId)
    return {
        channelTitle: connection.channelTitle,
        items: videos,
        nextPageToken: playlist.nextPageToken || null
    }
}

export const importYouTubeVideos = async (connection, videoIds) => {
    const accessToken = await getAccessToken(connection)
    const videos = await findVideoDetails(videoIds, accessToken, connection.channelId)
    if (videos.length !== videoIds.length) {
        throw new YouTubeServiceError(
            "invalid-selection",
            "Select only public videos from your connected channel",
            400
        )
    }

    const userId = connection.userId
    await clearYouTubeVideoCache(userId)
    await YouTubeVideo.bulkWrite(videos.map((video) => ({
        updateOne: {
            filter: { userId, videoId: video.videoId },
            update: { $set: { ...video, userId } },
            upsert: true
        }
    })))
    return videos.length
}

export const syncYouTubeConnection = async (connection) => {
    await clearYouTubeVideoCache(connection.userId)
    const accessToken = await getAccessToken(connection)
    const imported = await YouTubeVideo.find({ userId: connection.userId })
        .select("videoId")
        .lean()
    const validVideos = []

    for (let offset = 0; offset < imported.length; offset += 50) {
        const batch = imported.slice(offset, offset + 50)
        validVideos.push(...await findVideoDetails(
            batch.map((video) => video.videoId),
            accessToken,
            connection.channelId,
            "sync"
        ))
    }

    const validIds = validVideos.map((video) => video.videoId)
    if (validIds.length) {
        await YouTubeVideo.bulkWrite(validVideos.map((video) => ({
            updateOne: {
                filter: { userId: connection.userId, videoId: video.videoId },
                update: { $set: { ...video, userId: connection.userId } }
            }
        })))
    }
    await YouTubeVideo.deleteMany({
        userId: connection.userId,
        ...(validIds.length ? { videoId: { $nin: validIds } } : {})
    })
    await YouTubeConnection.updateOne(
        { _id: connection._id },
        { $set: { lastSyncedAt: new Date() } }
    )
    return validVideos.length
}

const revokeRefreshToken = async (encryptedRefreshToken) => {
    let refreshToken
    try {
        refreshToken = decryptRefreshToken(encryptedRefreshToken)
    } catch {
        return false
    }

    try {
        const response = await fetch(YOUTUBE_REVOKE_URL, {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ token: refreshToken }),
            signal: AbortSignal.timeout(10000)
        })
        return response.ok
    } catch {
        return false
    }
}

export const disconnectYouTubeAccount = async (userId, removeGoogleIdentity = false) => {
    await clearYouTubeVideoCache(userId)
    const connection = await YouTubeConnection.findOne({ userId })
        .select("+encryptedRefreshToken +googleSubject")
    const revoked = connection
        ? await revokeRefreshToken(connection.encryptedRefreshToken)
        : true

    await Promise.all([
        YouTubeConnection.deleteOne({ userId }),
        YouTubeVideo.deleteMany({ userId }),
        ...(removeGoogleIdentity ? [GoogleIdentity.deleteMany({ userId })] : [])
    ])
    return { connected: false, revoked }
}

export const syncDueYouTubeConnections = async () => {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const connections = await YouTubeConnection.find({
        $or: [{ lastSyncedAt: null }, { lastSyncedAt: { $lt: cutoff } }]
    })
        .select("+encryptedRefreshToken +googleSubject")
        .limit(20)

    for (const connection of connections) {
        try {
            const activeUser = await User.exists({
                _id: connection.userId,
                $or: [{ accountStatus: "active" }, { accountStatus: { $exists: false } }]
            })
            if (!activeUser) continue
            await syncYouTubeConnection(connection)
        } catch (error) {
            console.warn(JSON.stringify({
                level: "warn",
                event: "youtube-sync-failed",
                code: error?.code || error?.name || "UnknownError"
            }))
        }
    }
}

let syncTimer
export const startYouTubeSyncScheduler = () => {
    if (syncTimer) return
    syncTimer = setInterval(() => {
        syncDueYouTubeConnections().catch((error) => {
            console.warn(JSON.stringify({
                level: "warn",
                event: "youtube-sync-scheduler-failed",
                error: error?.name || "UnknownError"
            }))
        })
    }, 6 * 60 * 60 * 1000)
    syncTimer.unref()
}
