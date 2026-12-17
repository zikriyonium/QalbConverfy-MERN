import express from "express"
import {
    editProfile,
    follow,
    followingList,
    getCurrentUser,
    getProfile,
    search,
    suggestedUsers
} from "./controller.js"
import { getAllNotifications, markAsRead } from "../notifications/controller.js"
import isAuth from "../../middlewares/isAuth.js"
import { imageUpload, validateImageUpload } from "../../middlewares/multer.js"
import { validateBody, validateParams, validateQuery } from "../../middlewares/validate.js"
import { authLimiter } from "../../middlewares/rateLimit.js"
import {
    editProfileSchema,
    markAsReadSchema,
    searchSchema,
    targetUserParamsSchema,
    userNameParamsSchema
} from "./schema.js"

const userRouter = express.Router()

userRouter.get("/current", isAuth, getCurrentUser)
userRouter.get("/suggested", isAuth, suggestedUsers)
userRouter.get("/getProfile/:userName", isAuth, validateParams(userNameParamsSchema), getProfile)
userRouter.post("/follow/:targetUserId", isAuth, validateParams(targetUserParamsSchema), follow)
userRouter.delete("/follow/:targetUserId", isAuth, validateParams(targetUserParamsSchema), follow)
userRouter.get("/followingList", isAuth, followingList)
userRouter.get("/search", isAuth, validateQuery(searchSchema), search)
userRouter.get("/getAllNotifications", isAuth, getAllNotifications)
userRouter.post("/markAsRead", isAuth, validateBody(markAsReadSchema), markAsRead)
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
