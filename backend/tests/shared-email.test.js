import test from "node:test"
import assert from "node:assert/strict"
import { dropUniqueEmailIndex } from "../modules/users/migrations.js"
import { changeEmailSchema, resetPasswordSchema, sendOtpSchema, verifyOtpSchema } from "../validation/schemas.js"
import authRouter from "../modules/auth/routes.js"

test("multiple-account recovery accepts username targeting and optional account selection", () => {
    assert.equal(sendOtpSchema.safeParse({ email: "shared@example.com" }).success, true)
    assert.equal(sendOtpSchema.safeParse({ email: "shared@example.com", userName: "second.account" }).success, true)
    assert.equal(verifyOtpSchema.safeParse({ email: "shared@example.com", otp: "123456" }).success, true)
    assert.equal(resetPasswordSchema.safeParse({
        resetToken: "a".repeat(43),
        userName: "second.account",
        password: "new-password"
    }).success, true)
})

test("email change validation normalizes the new address", () => {
    const result = changeEmailSchema.safeParse({ email: "New.Address@Example.com" })
    assert.equal(result.success, true)
    assert.equal(result.data.email, "new.address@example.com")
})

test("email migration drops only the unique email index and creates a non-unique index", async () => {
    const dropped = []
    const created = []
    const collection = {
        async indexes() {
            return [
                { name: "_id_", key: { _id: 1 } },
                { name: "email_1", key: { email: 1 }, unique: true },
                { name: "userName_1", key: { userName: 1 }, unique: true }
            ]
        },
        async dropIndex(name) { dropped.push(name) },
        async createIndex(key, options) { created.push({ key, options }) }
    }

    assert.equal(await dropUniqueEmailIndex(collection), true)
    assert.deepEqual(dropped, ["email_1"])
    assert.deepEqual(created, [{ key: { email: 1 }, options: { name: "email_1" } }])
})

test("email migration leaves an existing non-unique email index intact", async () => {
    let dropped = false
    let created = false
    const collection = {
        async indexes() {
            return [{ name: "email_1", key: { email: 1 }, unique: false }]
        },
        async dropIndex() { dropped = true },
        async createIndex() { created = true }
    }

    assert.equal(await dropUniqueEmailIndex(collection), false)
    assert.equal(dropped, false)
    assert.equal(created, false)
})

test("email migration creates the non-unique index for a new users collection", async () => {
    let created = false
    const collection = {
        async indexes() {
            const error = new Error("namespace missing")
            error.code = 26
            throw error
        },
        async createIndex(key, options) {
            created = key.email === 1 && options.name === "email_1"
        }
    }

    assert.equal(await dropUniqueEmailIndex(collection), false)
    assert.equal(created, true)
})

test("passkey enrollment requires an authenticated session", () => {
    const route = authRouter.stack.find((layer) => layer.route?.path === "/passkeys/registration/options")
    assert.ok(route)
    assert.equal(route.route.stack[0].handle.name, "isAuth")
})
