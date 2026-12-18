import test from "node:test"
import assert from "node:assert/strict"
import {
    createGroupSchema,
    messageEditSchema,
    messageReactionSchema
} from "../modules/chat/schema.js"
import { notificationPreferencesSchema } from "../validation/schemas.js"

test("chat edit and reaction schemas validate", () => {
    assert.equal(messageEditSchema.safeParse({ message: "Edited message" }).success, true)
    assert.equal(messageEditSchema.safeParse({ message: "" }).success, false)
    assert.equal(messageReactionSchema.safeParse({ emoji: "❤️" }).success, true)
})

test("group chat and notification preference schemas validate", () => {
    assert.equal(createGroupSchema.safeParse({
        name: "Close Friends",
        participantIds: ["507f1f77bcf86cd799439011"]
    }).success, true)
    assert.equal(createGroupSchema.safeParse({ name: "", participantIds: [] }).success, false)
    assert.equal(notificationPreferencesSchema.safeParse({
        push: true,
        email: false,
        quietHours: { enabled: true, start: "22:00", end: "07:00" }
    }).success, true)
})
