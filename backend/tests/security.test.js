import test from "node:test"
import assert from "node:assert/strict"
import express from "express"
import User from "../models/user.model.js"
import { serializeAuthenticatedUser } from "../modules/users/serialization.js"
import { sanitizeRequest } from "../middlewares/sanitize.js"
import {
    generateOtp,
    generateResetToken,
    hashOtp,
    hashResetToken,
    shouldClearOtp
} from "../utils/otp.js"

test("OTP generation uses exactly six decimal digits", () => {
    for (let attempt = 0; attempt < 50; attempt += 1) {
        assert.match(generateOtp(), /^\d{6}$/)
    }
})

test("OTP values are HMAC-hashed and attempts stop at five", () => {
    process.env.JWT_SECRET = "test-only-secret-for-unit-tests"
    const otp = generateOtp()
    const hash = hashOtp(otp)

    assert.notEqual(hash, otp)
    assert.equal(hashOtp(otp), hash)
    assert.equal(shouldClearOtp(4), false)
    assert.equal(shouldClearOtp(5), true)
    assert.equal(shouldClearOtp(6), true)
})

test("password-reset tokens are high-entropy and stored as one-way hashes", () => {
    const token = generateResetToken()

    assert.equal(Buffer.from(token, "base64url").length, 32)
    assert.notEqual(hashResetToken(token), token)
    assert.equal(hashResetToken(token), hashResetToken(token))
})

test("serialized users never contain credentials or recovery data", () => {
    const user = new User({
        name: "Test User",
        userName: "test_user",
        email: "private@example.test",
        emailVerified: false,
        password: "password-hash",
        emailVerificationOtpHash: "verification-hash",
        emailVerificationOtpExpires: new Date(),
        emailVerificationOtpAttempts: 4,
        resetOtpHash: "otp-hash",
        otpExpires: new Date(),
        otpAttempts: 4,
        passwordResetTokenHash: "reset-hash",
        passwordResetExpires: new Date(),
        sessionVersion: 2
    })

    const result = user.toJSON()
    const objectResult = user.toObject()
    for (const key of [
        "email",
        "password",
        "emailVerificationOtpHash",
        "emailVerificationOtpExpires",
        "emailVerificationOtpAttempts",
        "resetOtpHash",
        "otpExpires",
        "otpAttempts",
        "passwordResetTokenHash",
        "passwordResetExpires",
        "sessionVersion"
    ]) {
        assert.equal(Object.hasOwn(result, key), false, `${key} must not be serialized`)
        assert.equal(Object.hasOwn(objectResult, key), false, `${key} must not be converted to an object`)
    }
})

test("authenticated user serialization preserves consent without exposing private data", () => {
    const acceptedAt = new Date("2026-12-19T00:00:00.000Z")
    const user = new User({
        name: "Test User",
        userName: "test_user",
        email: "private@example.test",
        password: "password-hash",
        consent: {
            ageConfirmed: true,
            termsAcceptedAt: acceptedAt,
            privacyAcceptedAt: acceptedAt,
            parentalConsentRequired: false,
            parentalConsentStatus: "not-required"
        }
    })

    const result = serializeAuthenticatedUser(user)

    assert.equal(result.consent.ageConfirmed, true)
    assert.equal(result.consent.termsAcceptedAt, acceptedAt)
    assert.equal(result.consent.privacyAcceptedAt, acceptedAt)
    assert.equal(Object.hasOwn(result, "email"), false)
    assert.equal(Object.hasOwn(result, "password"), false)
})

test("request sanitization removes MongoDB operators from body, params and query", () => {
    const request = {
        body: { username: "user", "$where": "return true" },
        params: { userId: "valid", "nested.path": "blocked" },
        query: { keyWord: "term", "$ne": "blocked" }
    }
    let continued = false

    sanitizeRequest(request, {}, () => {
        continued = true
    })

    assert.equal(continued, true)
    assert.deepEqual(request.body, { username: "user" })
    assert.deepEqual(request.params, { userId: "valid" })
    assert.deepEqual(request.query, { keyWord: "term" })
})

test("request sanitization works with Express 5 query accessors", async () => {
    const app = express()
    app.use(sanitizeRequest)
    app.get("/search", (req, res) => res.json(req.query))
    const server = app.listen(0, "127.0.0.1")
    await new Promise((resolve) => server.once("listening", resolve))

    try {
        const address = server.address()
        const response = await fetch(`http://127.0.0.1:${address.port}/search?%24ne=blocked&keyWord=term`)
        assert.deepEqual(await response.json(), { keyWord: "term" })
    } finally {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve())
        })
    }
})
