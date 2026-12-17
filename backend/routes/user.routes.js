import express from "express"
import isAuth from "../middlewares/isAuth.js"
import { editProfile, follow, followingList, getAllNotifications, getCurrentUser, getProfile, markAsRead, search, suggestedUsers } from "../controllers/user.controllers.js"
import { imageUpload, validateImageUpload } from "../middlewares/multer.js"
import { validateBody, validateParams, validateQuery } from "../middlewares/validate.js"
import { editProfileSchema, markAsReadSchema, searchSchema, targetUserParamsSchema, userNameParamsSchema } from "../validation/schemas.js"


const userRouter=express.Router()

userRouter.get("/current",isAuth,getCurrentUser)
userRouter.get("/suggested",isAuth,suggestedUsers)
userRouter.get("/getProfile/:userName",isAuth,validateParams(userNameParamsSchema),getProfile)
userRouter.post("/follow/:targetUserId",isAuth,validateParams(targetUserParamsSchema),follow)
userRouter.delete("/follow/:targetUserId",isAuth,validateParams(targetUserParamsSchema),follow)
userRouter.get("/followingList",isAuth,followingList)
userRouter.get("/search",isAuth,validateQuery(searchSchema),search)
userRouter.get("/getAllNotifications",isAuth,getAllNotifications)
userRouter.post("/markAsRead",isAuth,validateBody(markAsReadSchema),markAsRead)
userRouter.post("/editProfile",isAuth,imageUpload.single("profileImage"),validateImageUpload,validateBody(editProfileSchema),editProfile)

export default userRouter