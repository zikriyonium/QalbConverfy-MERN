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
    Message.findByIdAndUpdate(messageId, { $set: fields }, { new: true, runValidators: true })
export const deleteMessage = (messageId) =>
    Message.findByIdAndUpdate(messageId, { $set: { deletedAt: new Date(), message: "", mediaUrl: "" } }, { new: true })
export const createGroupConversation = (fields) => Conversation.create(fields)
