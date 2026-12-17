import test from "node:test"
import assert from "node:assert/strict"
import { getAuthCookieOptions } from "../config/authCookie.js"

test("auth cookies default to strict same-site outside production", () => {
    assert.deepEqual(getAuthCookieOptions({ NODE_ENV: "development" }), {
        httpOnly: true,
        secure: false,
        sameSite: "strict",
        path: "/"
    })
})

test("cross-site auth cookies remain secure", () => {
    assert.deepEqual(getAuthCookieOptions({
        NODE_ENV: "production",
        AUTH_COOKIE_SAME_SITE: "none"
    }), {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        path: "/"
    })
})
