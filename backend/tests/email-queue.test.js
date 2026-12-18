import test from "node:test"
import assert from "node:assert/strict"
import { isEmailQueueEnabled } from "../modules/auth/queue.js"

test("email jobs run inline unless a separate worker is explicitly enabled", () => {
    assert.equal(isEmailQueueEnabled({ NODE_ENV: "production" }), false)
    assert.equal(isEmailQueueEnabled({ EMAIL_QUEUE_ENABLED: "false" }), false)
    assert.equal(isEmailQueueEnabled({ EMAIL_QUEUE_ENABLED: "true" }), true)
})
