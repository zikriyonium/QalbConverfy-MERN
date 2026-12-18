import User from "../../models/user.model.js"
import YouTubeVideo from "../../models/youtube-video.model.js"
import {
    disconnectYouTubeAccount,
    getImportedYouTubeVideos,
    getYouTubeConnection,
    importYouTubeVideos,
    previewYouTubeVideos,
    syncYouTubeConnection,
    YouTubeServiceError
} from "./service.js"

export const respondWithYouTubeError = (res, error, context) => {
    if (error instanceof YouTubeServiceError) {
        if (error.retryAfter) {
            res.set("Retry-After", String(error.retryAfter))
        }
        return res.status(error.status).json({ message: error.message, code: error.code })
    }

    const errorName = error instanceof Error ? error.name : "UnknownError"
    console.error(JSON.stringify({
        level: "error",
        timestamp: new Date().toISOString(),
        context,
        error: errorName
    }))
    return res.status(500).json({ message: "An unexpected error occurred" })
}

export const getYouTubeStatus = async (req, res) => {
    try {
        const [user, connection] = await Promise.all([
            User.findById(req.userId).select("+passwordAuthEnabled"),
            getYouTubeConnection(req.userId)
        ])
        if (!user) return res.status(404).json({ message: "User not found" })
        const importedCount = connection
            ? await YouTubeVideo.countDocuments({ userId: req.userId, expiresAt: { $gt: new Date() } })
            : 0

        return res.status(200).json({
            connected: Boolean(connection),
            requiresPassword: user.passwordAuthEnabled !== false,
            channelTitle: connection?.channelTitle || null,
            channelThumbnail: connection?.channelThumbnail || null,
            lastSyncedAt: connection?.lastSyncedAt || null,
            importedCount
        })
    } catch (error) {
        return respondWithYouTubeError(res, error, "youtube-status")
    }
}

export const getImportedVideos = async (req, res) => {
    try {
        const videos = await getImportedYouTubeVideos(req.userId)
        res.set("Cache-Control", "private, no-cache, must-revalidate")
        return res.status(200).json({ videos })
    } catch (error) {
        return respondWithYouTubeError(res, error, "youtube-imported-videos")
    }
}

export const previewVideos = async (req, res) => {
    try {
        const connection = await getYouTubeConnection(req.userId, true)
        if (!connection) {
            return res.status(403).json({ message: "Connect your YouTube channel first" })
        }
        const result = await previewYouTubeVideos(connection, req.validatedQuery.pageToken)
        res.set("Cache-Control", "no-store")
        return res.status(200).json(result)
    } catch (error) {
        return respondWithYouTubeError(res, error, "youtube-preview")
    }
}

export const importVideos = async (req, res) => {
    try {
        const connection = await getYouTubeConnection(req.userId, true)
        if (!connection) {
            return res.status(403).json({ message: "Connect your YouTube channel first" })
        }
        const importedCount = await importYouTubeVideos(connection, req.body.videoIds)
        return res.status(200).json({
            importedCount,
            message: `${importedCount} public video${importedCount === 1 ? "" : "s"} imported`
        })
    } catch (error) {
        return respondWithYouTubeError(res, error, "youtube-import")
    }
}

export const refreshYouTubeVideos = async (req, res) => {
    try {
        const connection = await getYouTubeConnection(req.userId, true)
        if (!connection) {
            return res.status(403).json({ message: "Connect your YouTube channel first" })
        }
        const refreshedCount = await syncYouTubeConnection(connection)
        return res.status(200).json({
            refreshedCount,
            message: "YouTube videos refreshed"
        })
    } catch (error) {
        return respondWithYouTubeError(res, error, "youtube-sync")
    }
}

export const disconnectYouTube = async (req, res) => {
    try {
        const result = await disconnectYouTubeAccount(req.userId)
        return res.status(200).json({
            message: result.revoked
                ? "YouTube disconnected and imported metadata deleted"
                : "Imported metadata deleted. Revoke QalbConverfy in Google account permissions to confirm access removal.",
            revocationConfirmed: result.revoked
        })
    } catch (error) {
        return respondWithYouTubeError(res, error, "youtube-disconnect")
    }
}
