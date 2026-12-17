import express from "express"
import isAuth from "../middlewares/isAuth.js"

import { getAllMessages, getPrevUserChats, sendMessage } from "../controllers/message.controllers.js"
import { imageUpload, validateImageUpload } from "../middlewares/multer.js"
import { validateBody, validateParams } from "../middlewares/validate.js"
import { receiverParamsSchema, sendMessageSchema } from "../validation/schemas.js"




const messageRouter=express.Router()

messageRouter.post("/send/:receiverId",isAuth,validateParams(receiverParamsSchema),imageUpload.single("image"),validateImageUpload,validateBody(sendMessageSchema),sendMessage)
messageRouter.get("/getAll/:receiverId",isAuth,validateParams(receiverParamsSchema),getAllMessages)
messageRouter.get("/prevChats",isAuth,getPrevUserChats)



export default messageRouter