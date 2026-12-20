import express from "express"
import {
    createGroupChat,
    deleteMessage,
    editMessage,
    getAllMessages,
    getPrevUserChats,
    markMessageSeen,
    reactToMessage,
    sendMessage
} from "./controller.js"
import isAuth from "../../middlewares/isAuth.js"
import { imageUpload, validateImageUpload } from "../../middlewares/multer.js"
import { validateBody, validateParams } from "../../middlewares/validate.js"
import { authLimiter, messageLimiter, authLimiter, chatActionLimiter } from "../../middlewares/rateLimit.js"
import {
    createGroupSchema,
    messageEditSchema,
    messageParamsSchema,
    messageReactionSchema,
    receiverParamsSchema,
    sendMessageSchema
} from "./schema.js"

const messageRouter = express.Router()

messageRouter.post("/send/:receiverId", isAuth, messageLimiter, validateParams(receiverParamsSchema), imageUpload.single("image"), validateImageUpload, validateBody(sendMessageSchema), sendMessage)
messageRouter.get("/getAll/:receiverId", isAuth, validateParams(receiverParamsSchema), getAllMessages)
messageRouter.get("/prevChats", isAuth, getPrevUserChats)
messageRouter.patch("/:messageId", isAuth, chatActionLimiter, validateParams(messageParamsSchema), validateBody(messageEditSchema), editMessage)
messageRouter.delete("/:messageId", isAuth, chatActionLimiter, validateParams(messageParamsSchema), deleteMessage)
messageRouter.post("/:messageId/reactions", isAuth, chatActionLimiter, validateParams(messageParamsSchema), validateBody(messageReactionSchema), reactToMessage)
messageRouter.post("/:messageId/seen", isAuth, validateParams(messageParamsSchema), markMessageSeen)
messageRouter.post("/groups", isAuth, authLimiter, validateBody(createGroupSchema), createGroupChat)

export default messageRouter
