import test from "node:test"
import assert from "node:assert/strict"
import YouTubeConnection from "../models/youtube-connection.model.js"
import YouTubeQuota from "../models/youtube-quota.model.js"
import YouTubeVideo from "../models/youtube-video.model.js"
import { importVideos, respondWithYouTubeError } from "../modules/youtube/controller.js"
import { decryptRefreshToken, encryptRefreshToken } from "../modules/google/crypto.js"
import {
    callYouTubeApi,
    disconnectYouTubeAccount,
    getYouTubeApiKeyName
} from "../modules/youtube/service.js"
import { YouTubeServiceError } from "../modules/youtube/service.js"

const makeResponse = () => ({
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
        this.statusCode = code
        return this
    },
    set(name, value) {
        this.headers[name] = value
        return this
    },
    json(body) {
        this.body = body
        return this
    }
})

const originalMethod = (model, name) => model[name]

test("YouTube API keys have fixed task assignments", () => {
    assert.equal(getYouTubeApiKeyName("publicMetadata"), "YT_API_KEY_1")
    assert.equal(getYouTubeApiKeyName("search"), "YT_API_KEY_2")
    assert.equal(getYouTubeApiKeyName("sync"), "YT_API_KEY_3")
})

test("an unconnected account cannot import YouTube videos", async () => {
    const originalFindOne = originalMethod(YouTubeConnection, "findOne")
    YouTubeConnection.findOne = () => ({
        select() { return this },
        then(resolve, reject) { return Promise.resolve(null).then(resolve, reject) }
    })
    const response = makeResponse()

    try {
        await importVideos({
            userId: "user-id",
            body: { videoIds: ["abcdefghijk"] }
        }, response)
    } finally {
        YouTubeConnection.findOne = originalFindOne
    }

    assert.equal(response.statusCode, 403)
    assert.deepEqual(response.body, { message: "Connect your YouTube channel first" })
})

test("quotaExceeded returns a clear retry response without exposing API credentials", async () => {
    const originalKey = process.env.YT_API_KEY_3
    const originalFetch = global.fetch
    const originalCounter = YouTubeQuota.findOneAndUpdate
    const originalAlertUpdate = YouTubeQuota.updateOne
    process.env.YT_API_KEY_3 = "server-only-test-key"
    YouTubeQuota.findOneAndUpdate = async () => ({ _id: "quota-id", units: 10, alertSent: false })
    YouTubeQuota.updateOne = async () => ({ modifiedCount: 0 })
    global.fetch = async () => ({
        ok: false,
        status: 403,
        async json() {
            return { error: { errors: [{ reason: "quotaExceeded" }] } }
        }
    })

    try {
        await assert.rejects(
            callYouTubeApi("sync", "videos", { part: "snippet" }, "access-token-test"),
            (error) => {
                assert.equal(error.code, "quotaExceeded")
                assert.equal(error.status, 429)
                assert.ok(error.retryAfter > 0)
                assert.equal(error.message.includes("server-only-test-key"), false)
                return true
            }
        )

        const response = makeResponse()
        respondWithYouTubeError(response, new YouTubeServiceError(
            "quotaExceeded",
            "YouTube API quota is temporarily exhausted",
            429,
            1800
        ), "test")
        assert.equal(response.statusCode, 429)
        assert.equal(response.headers["Retry-After"], "1800")
        assert.deepEqual(response.body, {
            message: "YouTube API quota is temporarily exhausted",
            code: "quotaExceeded"
        })
    } finally {
        if (originalKey === undefined) delete process.env.YT_API_KEY_3
        else process.env.YT_API_KEY_3 = originalKey
        global.fetch = originalFetch
        YouTubeQuota.findOneAndUpdate = originalCounter
        YouTubeQuota.updateOne = originalAlertUpdate
    }
})

test("disconnect revokes refresh token and removes connection and imported metadata", async () => {
    const originalKey = process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY
    const originalFetch = global.fetch
    const originalFindOne = YouTubeConnection.findOne
    const originalDeleteConnection = YouTubeConnection.deleteOne
    const originalDeleteVideos = YouTubeVideo.deleteMany
    const key = Buffer.from("fedcba9876543210fedcba9876543210").toString("base64")
    process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY = key
    const refreshToken = "private-refresh-token-test"
    const encryptedRefreshToken = encryptRefreshToken(refreshToken, key)
    let deletedConnection = false
    let deletedVideos = false
    let revoked = false

    YouTubeConnection.findOne = () => ({
        select() {
            return Promise.resolve({ encryptedRefreshToken })
        }
    })
    YouTubeConnection.deleteOne = async () => {
        deletedConnection = true
    }
    YouTubeVideo.deleteMany = async () => {
        deletedVideos = true
    }
    global.fetch = async (url, options) => {
        assert.equal(url, "https://oauth2.googleapis.com/revoke")
        const params = new URLSearchParams(options.body)
        revoked = params.get("token") === refreshToken
        return { ok: true }
    }

    try {
        const result = await disconnectYouTubeAccount("user-id")
        assert.equal(result.revoked, true)
        assert.equal(revoked, true)
        assert.equal(deletedConnection, true)
        assert.equal(deletedVideos, true)
        assert.equal(decryptRefreshToken(encryptedRefreshToken, key), refreshToken)
    } finally {
        if (originalKey === undefined) delete process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY
        else process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY = originalKey
        global.fetch = originalFetch
        YouTubeConnection.findOne = originalFindOne
        YouTubeConnection.deleteOne = originalDeleteConnection
        YouTubeVideo.deleteMany = originalDeleteVideos
    }
})
