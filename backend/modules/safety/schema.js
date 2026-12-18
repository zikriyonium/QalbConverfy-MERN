import { z } from "zod"

const objectId = z.string().regex(/^[a-f\d]{24}$/i)

export const reportSchema = z.object({
    targetType: z.enum(["post", "loop", "story", "comment", "user"]),
    targetId: objectId,
    reason: z.enum([
        "spam", "harassment", "hate", "nudity", "violence",
        "copyright", "impersonation", "illegal", "other"
    ]),
    details: z.string().trim().max(2000).optional()
})

export const relationshipSchema = z.object({
    targetUserId: objectId
})

export const adminTargetSchema = z.object({
    targetUserId: objectId
})

export const adminActionSchema = z.object({
    action: z.enum(["suspend", "ban", "restore"]),
    reason: z.string().trim().min(1).max(2000)
})

export const reportReviewSchema = z.object({
    status: z.enum(["reviewing", "resolved", "dismissed"]),
    resolution: z.string().trim().max(2000).optional(),
    removeContent: z.boolean().optional()
})

export const appealSchema = z.object({
    reason: z.string().trim().min(1).max(2000),
    reportId: objectId.optional()
})
