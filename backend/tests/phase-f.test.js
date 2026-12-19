import test from "node:test"
import assert from "node:assert/strict"
import { originGuard } from "../middlewares/originGuard.js"
import { getFrontendOrigins } from "../config/frontendOrigins.js"

test("development frontend origins include localhost and 127.0.0.1 without weakening production", () => {
    assert.deepEqual(
        getFrontendOrigins({ configuredOrigins: "https://app.zeaipc.in", production: false }),
        [
            "https://app.zeaipc.in",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:5173",
            "http://127.0.0.1:5173"
        ]
    )
    assert.deepEqual(
        getFrontendOrigins({ configuredOrigins: "https://app.zeaipc.in", production: true }),
        ["https://app.zeaipc.in"]
    )
})

test("origin guard allows safe and same-origin mutations", () => {
    let status
    const allowed = {
        method: "POST",
        headers: { origin: "https://app.zeaipc.in" }
    }
    const response = { statusCode: 200, status(code) { status = code; return this } }
    process.env.FRONTEND_ORIGIN = "https://app.zeaipc.in"
    let nextCalled = false
    originGuard(allowed, response, () => { nextCalled = true })
    assert.equal(status, undefined)
    assert.equal(nextCalled, true)
})

test("origin guard rejects mutations from a different origin", () => {
    let statusCode
    const response = {
        status(code) { statusCode = code; return this },
        json() {}
    }
    process.env.FRONTEND_ORIGIN = "https://app.zeaipc.in"
    originGuard({
        method: "DELETE",
        headers: { origin: "https://evil.example" }
    }, response, () => {})
    assert.equal(statusCode, 403)
})

test("origin guard allows local Vite origin during development", () => {
    const originalNodeEnv = process.env.NODE_ENV
    const originalRender = process.env.RENDER
    delete process.env.NODE_ENV
    delete process.env.RENDER
    try {
        let nextCalled = false
        originGuard({
            method: "POST",
            headers: { origin: "http://127.0.0.1:5173" }
        }, { status() { return this }, json() {} }, () => { nextCalled = true })
        assert.equal(nextCalled, true)
    } finally {
        if (originalNodeEnv === undefined) delete process.env.NODE_ENV
        else process.env.NODE_ENV = originalNodeEnv
        if (originalRender === undefined) delete process.env.RENDER
        else process.env.RENDER = originalRender
    }
})
