import { z } from "zod"

const objectId = /^[a-f\d]{24}$/i
const searchTypes = ["accounts", "posts", "loops", "hashtags"]

export const searchQuerySchema = z.object({
    type: z.enum(searchTypes),
    query: z.string().trim().min(1).max(80),
    cursor: z.string().trim().min(1).max(100).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20)
}).superRefine((value, context) => {
    if (value.cursor && value.type !== "hashtags" && !objectId.test(value.cursor)) {
        context.addIssue({
            code: "custom",
            path: ["cursor"],
            message: "Invalid pagination cursor"
        })
    }
})

export const relationshipSearchQuerySchema = z.object({
    direction: z.enum(["followers", "following"]),
    query: z.string().trim().max(80).optional(),
    cursor: z.string().trim().regex(objectId).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20)
})
