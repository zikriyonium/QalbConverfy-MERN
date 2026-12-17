import test from "node:test"
import assert from "node:assert/strict"
import { buildBrevoMessage, sendEmail } from "../config/Mail.js"
import { verifyEmailSchema } from "../validation/schemas.js"

test("verification email contains the OTP and its expiry without exposing account state", () => {
    const message = buildBrevoMessage({
        type: "email-verification-otp",
        email: "person@example.test",
        otp: "123456"
    })

    assert.equal(message.subject, "Confirm your QalbConverfy account")
    assert.deepEqual(message.to, [{ email: "person@example.test" }])
    assert.match(message.htmlContent, /123456/)
    assert.match(message.htmlContent, /5 minutes/)
})

test("welcome email escapes user-provided HTML", () => {
    const message = buildBrevoMessage({
        type: "welcome",
        email: "person@example.test",
        name: "<script>alert(1)</script>"
    })

    assert.match(message.htmlContent, /&lt;script&gt;/)
    assert.doesNotMatch(message.htmlContent, /<script>/)
})

test("verification endpoint schema accepts only six-digit codes", () => {
    assert.equal(verifyEmailSchema.safeParse({ otp: "004201" }).success, true)
    assert.equal(verifyEmailSchema.safeParse({ otp: "4201" }).success, false)
    assert.equal(verifyEmailSchema.safeParse({ otp: "12a456" }).success, false)
})

test("Brevo delivery uses configured credentials and surfaces provider failures", async () => {
    const originalFetch = globalThis.fetch
    const originalEnv = {
        BREVO_API_KEY: process.env.BREVO_API_KEY,
        BREVO_SENDER_EMAIL: process.env.BREVO_SENDER_EMAIL,
        BREVO_SENDER_NAME: process.env.BREVO_SENDER_NAME
    }
    let request

    process.env.BREVO_API_KEY = "unit-test-key"
    process.env.BREVO_SENDER_EMAIL = "sender@example.test"
    process.env.BREVO_SENDER_NAME = "Unit Test"
    globalThis.fetch = async (url, options) => {
        request = { url, options }
        return { ok: false, status: 503 }
    }

    try {
        await assert.rejects(
            sendEmail({
                type: "password-reset-otp",
                email: "person@example.test",
                otp: "123456"
            }),
            /Brevo request failed with status 503/
        )
        assert.equal(request.url, "https://api.brevo.com/v3/smtp/email")
        assert.equal(request.options.headers["api-key"], "unit-test-key")
        assert.equal(JSON.parse(request.options.body).subject, "Reset your QalbConverfy password")
    } finally {
        globalThis.fetch = originalFetch
        for (const [key, value] of Object.entries(originalEnv)) {
            if (value === undefined) {
                delete process.env[key]
            } else {
                process.env[key] = value
            }
        }
    }
})
