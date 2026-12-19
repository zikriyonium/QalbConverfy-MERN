import { z } from "zod"

const objectId = z.string().regex(/^[a-f\d]{24}$/i)
const reservedUsernames = new Set([
    "admin", "api", "auth", "feed", "home", "messages", "notifications",
    "profile", "search", "settings", "signin", "signup", "story", "upload",
    "loops", "forgot-password", "terms", "privacy", "verify-email"
])
const username = z.string().trim().min(1).max(30)
    .regex(/^[a-zA-Z0-9._-]+$/)
    .refine((value) => !reservedUsernames.has(value.toLowerCase()), "Reserved username")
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

export const sendOtpSchema = z.object({
    email,
    userName: username.optional()
})

export const verifyOtpSchema = z.object({
    email,
    otp: z.string().regex(/^\d{6}$/),
    userName: username.optional()
})

export const verifyEmailSchema = z.object({
    otp: z.string().regex(/^\d{6}$/)
})

export const resetPasswordSchema = z.object({
    resetToken: z.string().min(43).max(128),
    userName: username.optional(),
    password
})

export const changeEmailSchema = z.object({ email })
export const verifyEmailChangeSchema = z.object({
    otp: z.string().regex(/^\d{6}$/)
})

export const postUploadSchema = z.object({
    caption: z.string().max(2200).optional(),
    mediaType: z.enum(["image", "video"]),
    altText: z.string().max(1000).optional(),
    location: z.string().max(200).optional(),
    draft: z.enum(["true", "false"]).optional().transform((value) => value === "true"),
    hashtags: z.string().max(500).optional(),
    pollQuestion: z.string().max(500).optional(),
    pollOptions: z.string().max(1500).optional()
    ,zubaanOriginalLanguage: z.enum(["hi","hinglish","ur","en","other"]).optional(),
    zubaanHindi: z.string().max(2200).optional(),
    zubaanHinglish: z.string().max(2200).optional(),
    zubaanUrdu: z.string().max(2200).optional(),
    aiGenerated: z.enum(["true","false"]).optional().transform((value) => value === "true"),
    originalCredit: z.string().max(500).optional()
})
export const signedUploadSchema = z.object({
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
export const postListQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).optional(),
    cursor: objectId.optional()
})
export const postEditSchema = z.object({
    caption: z.string().max(2200).optional(),
    altText: z.string().max(1000).optional(),
    location: z.string().max(200).optional()
})
export const postReplySchema = z.object({
    message: z.string().trim().min(1).max(2000)
})
export const postReplyParamsSchema = z.object({
    postId: objectId,
    commentId: objectId
})
export const pollVoteSchema = z.object({
    optionIndex: z.coerce.number().int().min(0).max(9)
})
export const trendingQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).optional()
})
export const exploreQuerySchema = z.object({
    hashtag: z.string().trim().regex(/^#[a-zA-Z0-9_]+$/).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional()
})
export const loopListQuerySchema = postListQuerySchema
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
    message: z.string().max(5000).optional(),
    replyTo: objectId.optional()
})

export const markAsReadSchema = z.object({
    notificationId: z.union([
        objectId,
        z.array(objectId).min(1).max(100)
    ])
})

export const consentSchema = z.object({
    ageConfirmed: z.boolean(),
    birthYear: z.number().int().min(1900).max(new Date().getFullYear()).optional(),
    termsAccepted: z.boolean(),
    privacyAccepted: z.boolean()
}).refine((value) => value.ageConfirmed && value.termsAccepted && value.privacyAccepted, "Consent required")

export const privacySchema = z.object({
    isPrivate: z.boolean()
})

export const followRequestSchema = z.object({
    accept: z.boolean()
})

export const closeFriendSchema = z.object({
    targetUserId: objectId
})
export const sukoonSchema = z.object({
    enabled: z.boolean(),
    dailyMinutes: z.number().int().min(1).max(1440)
})
export const zubaanSchema = z.object({
    originalLanguage: z.enum(["hi", "hinglish", "ur", "en", "other"]),
    hindi: z.string().max(2200).optional(),
    hinglish: z.string().max(2200).optional(),
    urdu: z.string().max(2200).optional()
})
export const asliSchema = z.object({
    aiGenerated: z.boolean(),
    originalCredit: z.string().trim().max(500).optional()
})
export const letterSchema = z.object({
    recipientId: objectId,
    message: z.string().trim().min(1).max(10000),
    deliverAt: z.coerce.date().refine((date) => date.getTime() > Date.now(), "Delivery must be in the future")
})

export const messageEditSchema = z.object({
    message: z.string().trim().min(1).max(5000)
})
export const messageReactionSchema = z.object({
    emoji: z.string().trim().min(1).max(32)
})
export const notificationPreferencesSchema = z.object({
    push: z.boolean().optional(),
    email: z.boolean().optional(),
    quietHours: z.object({
        enabled: z.boolean(),
        start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
        end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional()
    }).optional()
})
export const createGroupSchema = z.object({
    name: z.string().trim().min(1).max(100),
    participantIds: z.array(objectId).min(1).max(256)
})
export const messageParamsSchema = z.object({
    messageId: objectId
})
