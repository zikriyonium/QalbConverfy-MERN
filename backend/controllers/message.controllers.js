import uploadOnCloudinary from "../config/cloudinary.js"
import { getSocketId, io } from "../socket.js"
import { sendServerError } from "../utils/http.js"
import { getUser } from "../modules/users/service.js"
import {
    editChatMessage,
    getConversation,
    getUserConversations,
    openConversation,
    openGroupConversation,
    sendChatMessage,
    getChatMessage,
    softDeleteChatMessage
} from "../modules/chat/service.js"

const notifyMessageParticipants = (event, message, payload) => {
    const participants = new Set([message.sender, message.receiver]
        .filter(Boolean)
        .map((participant) => String(participant._id || participant)))
    for (const userId of participants) {
        const socketId = getSocketId(userId)
        if (socketId) io.to(socketId).emit(event, payload)
    }
}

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
            image,
            mediaUrl: image,
            mediaType: req.file ? "image" : undefined,
            replyTo: req.body.replyTo || undefined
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

export const editMessage = async (req, res) => {
    try {
        const message = await getChatMessage(req.params.messageId)
        if (!message) return res.status(404).json({ message: "Message not found" })
        if (message.sender.toString() !== req.userId.toString()) {
            return res.status(403).json({ message: "You can only edit your own message" })
        }
        if (message.deletedAt) return res.status(400).json({ message: "Deleted messages cannot be edited" })
        const updated = await editChatMessage(message._id, {
            message: req.body.message,
            editedAt: new Date()
        })
        notifyMessageParticipants("messageEdited", updated, updated)
        return res.status(200).json(updated)
    } catch (error) {
        return sendServerError(res, error, "edit-message")
    }
}

export const deleteMessage = async (req, res) => {
    try {
        const message = await getChatMessage(req.params.messageId)
        if (!message) return res.status(404).json({ message: "Message not found" })
        if (message.sender.toString() !== req.userId.toString()) {
            return res.status(403).json({ message: "You can only delete your own message" })
        }
        const updated = await softDeleteChatMessage(message._id)
        notifyMessageParticipants("messageDeleted", updated, { messageId: updated._id, deletedAt: updated.deletedAt })
        return res.status(200).json(updated)
    } catch (error) {
        return sendServerError(res, error, "delete-message")
    }
}

export const reactToMessage = async (req, res) => {
    try {
        const message = await getChatMessage(req.params.messageId)
        if (!message) return res.status(404).json({ message: "Message not found" })
        if (
            message.sender.toString() !== req.userId.toString() &&
            message.receiver?.toString() !== req.userId.toString()
        ) {
            return res.status(403).json({ message: "You are not part of this conversation" })
        }
        message.reactions = message.reactions || []
        message.reactions = message.reactions.filter((reaction) =>
            reaction.user.toString() !== req.userId.toString()
        )
        message.reactions.push({ user: req.userId, emoji: req.body.emoji })
        await message.save()
        notifyMessageParticipants("messageReaction", message, message)
        return res.status(200).json(message)
    } catch (error) {
        return sendServerError(res, error, "react-message")
    }
}

export const markMessageSeen = async (req, res) => {
    try {
        const message = await getChatMessage(req.params.messageId)
        if (!message) return res.status(404).json({ message: "Message not found" })
        if (message.receiver?.toString() !== req.userId.toString()) {
            return res.status(403).json({ message: "Only the recipient can mark this message seen" })
        }
        if (!message.seenBy.some((id) => id.toString() === req.userId.toString())) {
            message.seenBy.push(req.userId)
            await message.save()
        }
        notifyMessageParticipants("messageSeen", message, { messageId: message._id, userId: req.userId })
        return res.status(200).json({ seen: true })
    } catch (error) {
        return sendServerError(res, error, "mark-message-seen")
    }
}

export const createGroupChat = async (req, res) => {
    try {
        const uniqueParticipants = [...new Set([req.userId.toString(), ...req.body.participantIds])]
        const conversation = await openGroupConversation({
            name: req.body.name,
            type: "group",
            admins: [req.userId],
            participants: uniqueParticipants,
            messages: []
        })
        return res.status(201).json(conversation)
    } catch (error) {
        return sendServerError(res, error, "create-group-chat")
    }
}
