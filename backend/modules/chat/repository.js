import Conversation from "../../models/conversation.model.js"
import Message from "../../models/message.model.js"

export const findConversation = (participants) =>
    Conversation.findOne({ participants: { $all: participants, $size: 2 } })
export const findUserConversations = (userId) =>
    Conversation.find({ participants: userId })
export const createConversation = (fields) => Conversation.create(fields)
export const createMessage = (fields) => Message.create(fields)
export const findMessageById = (messageId) => Message.findById(messageId)
export const updateMessage = (messageId, fields) =>
    Message.findByIdAndUpdate(messageId, { $set: fields }, { returnDocument: "after", runValidators: true })
export const deleteMessage = (messageId) =>
    Message.findByIdAndUpdate(messageId, { $set: { deletedAt: new Date(), message: "", mediaUrl: "" } }, { returnDocument: "after" })
export const createGroupConversation = (fields) => Conversation.create(fields)
