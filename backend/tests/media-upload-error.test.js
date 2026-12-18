import test from "node:test"
import assert from "node:assert/strict"
import {
    mapMediaProviderError,
    MediaUploadError
} from "../utils/mediaUploadError.js"
import { sendServerError } from "../utils/http.js"

test("Cloudinary authentication failures return a safe actionable upload error", () => {
    const error = mapMediaProviderError({
        http_code: 401,
        message: "sensitive provider details must not reach the user"
    })

    assert.ok(error instanceof MediaUploadError)
    assert.equal(error.code, "MEDIA_STORAGE_AUTH_FAILED")
    assert.equal(error.statusCode, 503)
    assert.doesNotMatch(error.message, /sensitive provider details/)
})

test("Cloudinary size and quota errors map to safe retry responses", () => {
    const tooLarge = mapMediaProviderError({ http_code: 413 })
    const rateLimited = mapMediaProviderError({ http_code: 429 })

    assert.equal(tooLarge.statusCode, 413)
    assert.match(tooLarge.message, /Choose a smaller file/)
    assert.equal(rateLimited.statusCode, 503)
    assert.match(rateLimited.message, /try again shortly/i)
})

test("upload server errors log safe codes and never expose provider messages", () => {
    const logged = []
    const originalConsoleError = console.error
    console.error = (entry) => logged.push(entry)

    const response = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code
            return this
        },
        json(body) {
            this.body = body
            return this
        }
    }

    try {
        const error = new MediaUploadError("MEDIA_STORAGE_AUTH_FAILED", 503, 401)
        sendServerError(response, error, "upload-post:media-storage")
    } finally {
        console.error = originalConsoleError
    }

    assert.equal(response.statusCode, 503)
    assert.equal(response.body.message, "Media storage is unavailable. Please try again later.")
    assert.match(logged[0], /MEDIA_STORAGE_AUTH_FAILED/)
    assert.match(logged[0], /providerStatus/)
    assert.doesNotMatch(logged[0], /api_secret|access_token/)
})

test("server logs include Mongo error codes without logging the database message", () => {
    const logged = []
    const originalConsoleError = console.error
    console.error = (entry) => logged.push(entry)

    const response = {
        status() { return this },
        json() { return this }
    }

    try {
        const error = new Error("sensitive database details")
        error.name = "MongoServerError"
        error.code = 11000
        error.codeName = "DuplicateKey"
        sendServerError(response, error, "upload-post:prepare-post")
    } finally {
        console.error = originalConsoleError
    }

    assert.match(logged[0], /"databaseCode":11000/)
    assert.match(logged[0], /"databaseCodeName":"DuplicateKey"/)
    assert.doesNotMatch(logged[0], /sensitive database details/)
})
