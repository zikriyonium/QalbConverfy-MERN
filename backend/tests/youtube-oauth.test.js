import test from "node:test"
import assert from "node:assert/strict"
import { decryptRefreshToken, encryptRefreshToken } from "../modules/google/crypto.js"
import {
    consumeGoogleOAuthState,
    createGoogleAuthorization,
    GOOGLE_SCOPES,
    OAuthError
} from "../modules/google/oauth.js"

const KEY = Buffer.from("0123456789abcdef0123456789abcdef").toString("base64")

test("Google OAuth state mismatch is rejected before Redis state is consumed", async () => {
    let consumed = false
    const redis = {
        status: "ready",
        async getdel() {
            consumed = true
            return null
        }
    }

    await assert.rejects(
        consumeGoogleOAuthState({
            providedState: "a".repeat(43),
            cookieState: "b".repeat(43),
            redis
        }),
        (error) => error instanceof OAuthError && error.code === "state-mismatch"
    )
    assert.equal(consumed, false)
})

test("OAuth state is one-time and scopes are limited to login or YouTube read-only", async () => {
    const originalEnvironment = {
        GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
        GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI
    }
    const entries = new Map()
    const redis = {
        status: "ready",
        async set(key, value) {
            entries.set(key, value)
            return "OK"
        },
        async getdel(key) {
            const value = entries.get(key)
            entries.delete(key)
            return value || null
        }
    }
    process.env.GOOGLE_CLIENT_ID = "test-client-id"
    process.env.GOOGLE_CLIENT_SECRET = "test-client-secret"
    process.env.GOOGLE_REDIRECT_URI = "https://api.example.test/api/auth/google/callback"

    try {
        const login = await createGoogleAuthorization({ purpose: "login", redis })
        const loginUrl = new URL(login.authorizationUrl)
        assert.deepEqual(loginUrl.searchParams.get("scope").split(" "), GOOGLE_SCOPES.login)
        const flow = await consumeGoogleOAuthState({
            providedState: login.state,
            cookieState: login.state,
            redis
        })
        assert.equal(flow.purpose, "login")
        await assert.rejects(
            consumeGoogleOAuthState({
                providedState: login.state,
                cookieState: login.state,
                redis
            }),
            (error) => error.code === "state-expired"
        )

        const youtube = await createGoogleAuthorization({
            purpose: "youtube",
            userId: "user-1",
            sessionVersion: 0,
            redis
        })
        const youtubeUrl = new URL(youtube.authorizationUrl)
        assert.deepEqual(youtubeUrl.searchParams.get("scope").split(" "), GOOGLE_SCOPES.youtube)
        assert.equal(youtubeUrl.searchParams.get("code_challenge_method"), "S256")
        assert.equal(youtubeUrl.searchParams.get("access_type"), "offline")
    } finally {
        for (const [key, value] of Object.entries(originalEnvironment)) {
            if (value === undefined) delete process.env[key]
            else process.env[key] = value
        }
    }
})

test("refresh tokens are encrypted with AES-256-GCM and tampering is rejected", () => {
    const encrypted = encryptRefreshToken("refresh-token-for-test", KEY)
    assert.notEqual(encrypted, "refresh-token-for-test")
    assert.equal(decryptRefreshToken(encrypted, KEY), "refresh-token-for-test")

    const envelope = JSON.parse(encrypted)
    envelope.ciphertext = Buffer.from("tampered").toString("base64")
    assert.throws(
        () => decryptRefreshToken(JSON.stringify(envelope), KEY),
        /could not be decrypted/
    )
})
