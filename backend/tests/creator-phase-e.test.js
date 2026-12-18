import test from "node:test"
import assert from "node:assert/strict"
import {
    playlistSchema,
    subscriptionSchema,
    tipSchema,
    watchHistorySchema
} from "../modules/creator/schema.js"

test("creator subscription and tip schemas validate", () => {
    assert.equal(subscriptionSchema.safeParse({
        creatorId: "507f1f77bcf86cd799439011"
    }).success, true)
    assert.equal(tipSchema.safeParse({
        creatorId: "507f1f77bcf86cd799439011",
        amountPaise: 500,
        provider: "razorpay"
    }).success, true)
    assert.equal(tipSchema.safeParse({
        creatorId: "bad",
        amountPaise: 50,
        provider: "razorpay"
    }).success, false)
})

test("playlist and watch history schemas validate", () => {
    assert.equal(playlistSchema.safeParse({
        title: "Daily Stories",
        isPublic: true,
        loopIds: ["507f1f77bcf86cd799439011"]
    }).success, true)
    assert.equal(watchHistorySchema.safeParse({ progressSeconds: 42 }).success, true)
    assert.equal(watchHistorySchema.safeParse({ progressSeconds: -1 }).success, false)
})
