import test from "node:test"
import assert from "node:assert/strict"
import {
    appealSchema,
    reportSchema,
    relationshipSchema
} from "../modules/safety/schema.js"
import { consentSchema, privacySchema } from "../validation/schemas.js"

test("report schema accepts supported content types and reasons", () => {
    assert.equal(reportSchema.safeParse({
        targetType: "post",
        targetId: "507f1f77bcf86cd799439011",
        reason: "copyright",
        details: "Original work used without permission"
    }).success, true)
    assert.equal(reportSchema.safeParse({
        targetType: "comment",
        targetId: "not-an-id",
        reason: "spam"
    }).success, false)
})

test("relationship and appeal schemas reject invalid actions", () => {
    assert.equal(relationshipSchema.safeParse({
        targetUserId: "507f1f77bcf86cd799439011"
    }).success, true)
    assert.equal(appealSchema.safeParse({ reason: "The action was mistaken" }).success, true)
    assert.equal(appealSchema.safeParse({ reason: "" }).success, false)
})

test("age and privacy consent schema require explicit consent", () => {
    assert.equal(consentSchema.safeParse({
        ageConfirmed: true,
        termsAccepted: true,
        privacyAccepted: true
    }).success, true)
    assert.equal(consentSchema.safeParse({
        ageConfirmed: false,
        termsAccepted: true,
        privacyAccepted: true
    }).success, false)
    assert.equal(privacySchema.safeParse({ isPrivate: true }).success, true)
})
