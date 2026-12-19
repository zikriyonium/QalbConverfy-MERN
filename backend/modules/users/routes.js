import express from "express"
import {
    editProfile,
    follow,
    followByUsername,
    followingList,
    getCurrentUser,
    getAccountEmail,
    getProfile,
    getPublicProfile,
    search,
    suggestedUsers,
    setPrivateAccount,
    respondToFollowRequest,
    saveConsent,
    exportAccount,
    deactivateAccount,
    deleteAccount,
    requestEmailChange,
    verifyEmailChange,
    updateNotificationPreferences,
    closeFriend,
    updateSukoonMode,
    createDilSeLetter,
    getQalbCard
} from "./controller.js"
import { getAllNotifications, markAsRead } from "../notifications/controller.js"
import isAuth from "../../middlewares/isAuth.js"
import { imageUpload, validateImageUpload } from "../../middlewares/multer.js"
import { validateBody, validateParams, validateQuery } from "../../middlewares/validate.js"
import { authLimiter, publicProfileLimiter } from "../../middlewares/rateLimit.js"
import optionalAuth from "../../middlewares/optionalAuth.js"
import {
    editProfileSchema,
    consentSchema,
    followRequestSchema,
    markAsReadSchema,
    privacySchema,
    notificationPreferencesSchema,
    closeFriendSchema,
    sukoonSchema,
    letterSchema,
    searchSchema,
    targetUserParamsSchema,
    userNameParamsSchema,
    changeEmailSchema,
    verifyEmailChangeSchema
} from "./schema.js"
import { z } from "zod"

const userRouter = express.Router()
export const publicUserRouter = express.Router()

publicUserRouter.get(
    "/:userName",
    publicProfileLimiter,
    optionalAuth,
    validateParams(userNameParamsSchema),
    getPublicProfile
)
userRouter.get("/current", isAuth, getCurrentUser)
userRouter.get("/email", isAuth, getAccountEmail)
userRouter.post("/email/change", isAuth, authLimiter, validateBody(changeEmailSchema), requestEmailChange)
userRouter.post("/email/verify-change", isAuth, authLimiter, validateBody(verifyEmailChangeSchema), verifyEmailChange)
userRouter.get("/suggested", isAuth, suggestedUsers)
userRouter.get("/getProfile/:userName", isAuth, validateParams(userNameParamsSchema), getProfile)
userRouter.post("/follow/:targetUserId", isAuth, validateParams(targetUserParamsSchema), follow)
userRouter.delete("/follow/:targetUserId", isAuth, validateParams(targetUserParamsSchema), follow)
userRouter.post("/follow-by-username/:userName", isAuth, authLimiter, validateParams(userNameParamsSchema), followByUsername)
userRouter.delete("/follow-by-username/:userName", isAuth, authLimiter, validateParams(userNameParamsSchema), followByUsername)
userRouter.get("/followingList", isAuth, followingList)
userRouter.get("/search", isAuth, validateQuery(searchSchema), search)
userRouter.get("/getAllNotifications", isAuth, getAllNotifications)
userRouter.post("/markAsRead", isAuth, validateBody(markAsReadSchema), markAsRead)
userRouter.patch("/privacy", isAuth, authLimiter, validateBody(privacySchema), setPrivateAccount)
userRouter.patch("/notification-preferences", isAuth, authLimiter, validateBody(notificationPreferencesSchema), updateNotificationPreferences)
userRouter.post("/close-friends/:targetUserId", isAuth, authLimiter, validateParams(closeFriendSchema), closeFriend)
userRouter.delete("/close-friends/:targetUserId", isAuth, validateParams(closeFriendSchema), closeFriend)
userRouter.patch("/sukoon", isAuth, authLimiter, validateBody(sukoonSchema), updateSukoonMode)
userRouter.post("/letters", isAuth, authLimiter, validateBody(letterSchema), createDilSeLetter)
userRouter.get("/card/:userName", validateParams(userNameParamsSchema), getQalbCard)
userRouter.post("/followRequests/:requesterId", isAuth, authLimiter, validateParams(z.object({ requesterId: z.string().regex(/^[a-f\d]{24}$/i) })), validateBody(followRequestSchema), respondToFollowRequest)
userRouter.post("/consent", isAuth, authLimiter, validateBody(consentSchema), saveConsent)
userRouter.get("/export", isAuth, exportAccount)
userRouter.post("/deactivate", isAuth, authLimiter, deactivateAccount)
userRouter.delete("/account", isAuth, authLimiter, deleteAccount)
userRouter.post(
    "/editProfile",
    isAuth,
    authLimiter,
    imageUpload.single("profileImage"),
    validateImageUpload,
    validateBody(editProfileSchema),
    editProfile
)

export default userRouter
