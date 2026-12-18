import { z } from "zod"

export const connectYouTubeSchema = z.object({
    password: z.string().min(1).max(128).optional()
}).strict()

export const previewYouTubeSchema = z.object({
    pageToken: z.string().max(512).optional()
}).strict()

export const emptyYouTubeSchema = z.object({}).strict()

export const importYouTubeVideosSchema = z.object({
    videoIds: z.array(z.string().regex(/^[A-Za-z0-9_-]{11}$/))
        .min(1)
        .max(50)
        .refine((videoIds) => new Set(videoIds).size === videoIds.length)
}).strict()

export const googleCallbackSchema = z.object({
    state: z.string().min(32).max(100),
    code: z.string().min(1).max(2048).optional(),
    error: z.string().max(100).optional()
})
