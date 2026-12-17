import uploadOnCloudinary from "../config/cloudinary.js"
import { getSocketId, io } from "../socket.js"
import { sendServerError } from "../utils/http.js"
import { getUser } from "../modules/users/service.js"
import {
    getConversation,
    getUserConversations,
    openConversation,
    sendChatMessage
} from "../modules/chat/service.js"

export const sendMessage = async (req, res) => {
    try {
        const senderId = req.userId
        const receiverId = req.params.receiverId
        const messageText = req.body.message?.trim()

        if (!messageText && !req.file) {
            return res.status(400).json({ message: "A message or image is required" })
        }

        const receiver = await getUser(receiverId).select("_id")
        if (!receiver) {
            return res.status(404).json({ message: "Recipient not found" })
        }

        const image = req.file ? await uploadOnCloudinary(req.file.path) : undefined
        const newMessage = await sendChatMessage({
            sender: senderId,
            receiver: receiverId,
            message: messageText,
            image
        })

        let conversation = await getConversation([senderId, receiverId])
        if (!conversation) {
            conversation = await openConversation({
                participants: [senderId, receiverId],
                messages: [newMessage._id]
            })
        } else {
            conversation.messages.push(newMessage._id)
            await conversation.save()
        }

        const receiverSocketId = getSocketId(receiverId)
        if (receiverSocketId) {
            io.to(receiverSocketId).emit("newMessage", newMessage)
        }

        return res.status(201).json(newMessage)
    } catch (error) {
        return sendServerError(res, error, "send-message")
    }
}

export const getAllMessages = async (req, res) => {
    try {
        const conversation = await getConversation([req.userId, req.params.receiverId])
            .then((result) => result?.populate("messages"))

        return res.status(200).json(conversation?.messages || [])
    } catch (error) {
        return sendServerError(res, error, "get-messages")
    }
}

export const getPrevUserChats = async (req, res) => {
    try {
        const conversations = await getUserConversations(req.userId)
            .populate("participants")
            .sort({ updatedAt: -1 })

        const previousUsers = new Map()
        for (const conversation of conversations) {
            for (const user of conversation.participants) {
                if (user._id.toString() !== req.userId.toString()) {
                    previousUsers.set(user._id.toString(), user)
                }
            }
        }

        return res.status(200).json(Array.from(previousUsers.values()))
    } catch (error) {
        return sendServerError(res, error, "get-previous-chats")
    }
}
