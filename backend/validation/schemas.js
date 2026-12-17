import { z } from "zod"

const objectId = z.string().regex(/^[a-f\d]{24}$/i)
const username = z.string().trim().min(1).max(30).regex(/^[a-zA-Z0-9._-]+$/)
const password = z.string().min(6).max(128)
const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase())

export const signUpSchema = z.object({
    name: z.string().trim().min(1).max(80),
    email,
    password,
    userName: username
})

export const signInSchema = z.object({
    userName: z.string().trim().min(1).max(30),
    password: z.string().min(1).max(128)
})

export const sendOtpSchema = z.object({ email })

export const verifyOtpSchema = z.object({
    email,
    otp: z.string().regex(/^\d{6}$/)
})

export const resetPasswordSchema = z.object({
    resetToken: z.string().min(43).max(128),
    password
})

export const postUploadSchema = z.object({
    caption: z.string().max(2200).optional(),
    mediaType: z.enum(["image", "video"])
})

export const loopUploadSchema = z.object({
    caption: z.string().max(2200).optional()
})

export const commentSchema = z.object({
    message: z.string().trim().min(1).max(2000)
})

export const editProfileSchema = z.object({
    name: z.string().trim().min(1).max(80),
    userName: username,
    bio: z.string().max(500).optional(),
    profession: z.string().max(100).optional(),
    gender: z.string().max(40).optional()
})

export const searchSchema = z.object({
    keyWord: z.string().trim().min(1).max(80)
})

export const targetUserParamsSchema = z.object({ targetUserId: objectId })
export const postParamsSchema = z.object({ postId: objectId })
export const loopParamsSchema = z.object({ loopId: objectId })
export const receiverParamsSchema = z.object({ receiverId: objectId })
export const storyParamsSchema = z.object({ storyId: objectId })
export const commentParamsSchema = z.object({
    postId: objectId,
    commentId: objectId
})
export const loopCommentParamsSchema = z.object({
    loopId: objectId,
    commentId: objectId
})
export const userNameParamsSchema = z.object({ userName: username })

export const sendMessageSchema = z.object({
    message: z.string().max(5000).optional()
})

export const markAsReadSchema = z.object({
    notificationId: z.union([
        objectId,
        z.array(objectId).min(1).max(100)
    ])
})
