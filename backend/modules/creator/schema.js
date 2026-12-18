import { z } from "zod"

const objectId = z.string().regex(/^[a-f\d]{24}$/i)

export const subscriptionSchema = z.object({
    creatorId: objectId
})
export const tipSchema = z.object({
    creatorId: objectId,
    amountPaise: z.number().int().min(100).max(10000000),
    provider: z.enum(["razorpay", "upi", "manual"])
})
export const playlistSchema = z.object({
    title: z.string().trim().min(1).max(200),
    loopIds: z.array(objectId).max(500).optional(),
    isPublic: z.boolean().optional()
})
export const watchHistorySchema = z.object({
    progressSeconds: z.number().finite().min(0).max(86400)
})
