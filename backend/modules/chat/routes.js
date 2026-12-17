import express from "express"
import { getAllMessages, getPrevUserChats, sendMessage } from "./controller.js"
import isAuth from "../../middlewares/isAuth.js"
import { imageUpload, validateImageUpload } from "../../middlewares/multer.js"
import { validateBody, validateParams } from "../../middlewares/validate.js"
import { authLimiter } from "../../middlewares/rateLimit.js"
import { receiverParamsSchema, sendMessageSchema } from "./schema.js"

const messageRouter = express.Router()

messageRouter.post("/send/:receiverId", isAuth, authLimiter, validateParams(receiverParamsSchema), imageUpload.single("image"), validateImageUpload, validateBody(sendMessageSchema), sendMessage)
messageRouter.get("/getAll/:receiverId", isAuth, validateParams(receiverParamsSchema), getAllMessages)
messageRouter.get("/prevChats", isAuth, getPrevUserChats)

export default messageRouter
