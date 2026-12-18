import test from "node:test"
import assert from "node:assert/strict"
import {
    closeFriendSchema,
    letterSchema,
    sukoonSchema
} from "../validation/schemas.js"

test("Qalb Circle and Sukoon settings validate", () => {
    assert.equal(closeFriendSchema.safeParse({
        targetUserId: "507f1f77bcf86cd799439011"
    }).success, true)
    assert.equal(sukoonSchema.safeParse({
        enabled: true,
        dailyMinutes: 30
    }).success, true)
    assert.equal(sukoonSchema.safeParse({
        enabled: true,
        dailyMinutes: 0
    }).success, false)
})

test("Dil Se Letter must target a user and be future dated", () => {
    assert.equal(letterSchema.safeParse({
        recipientId: "507f1f77bcf86cd799439011",
        message: "A future letter",
        deliverAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    }).success, true)
    assert.equal(letterSchema.safeParse({
        recipientId: "507f1f77bcf86cd799439011",
        message: "Too old",
        deliverAt: new Date(Date.now() - 1000).toISOString()
    }).success, false)
})
