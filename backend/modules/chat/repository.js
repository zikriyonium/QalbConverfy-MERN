import Conversation from "../../models/conversation.model.js"
import Message from "../../models/message.model.js"

export const findConversation = (participants) =>
    Conversation.findOne({ participants: { $all: participants, $size: 2 } })
export const findUserConversations = (userId) =>
    Conversation.find({ participants: userId })
export const createConversation = (fields) => Conversation.create(fields)
export const createMessage = (fields) => Message.create(fields)
