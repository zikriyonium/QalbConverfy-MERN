import test from "node:test"
import assert from "node:assert/strict"
import { originGuard } from "../middlewares/originGuard.js"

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
