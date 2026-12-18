import {
    createConversation,
    createMessage,
    createGroupConversation,
    findConversation,
    findMessageById,
    findUserConversations
    ,deleteMessage,
    updateMessage
} from "./repository.js"

export const getConversation = (participants) => findConversation(participants)
export const getUserConversations = (userId) => findUserConversations(userId)
export const openConversation = (fields) => createConversation(fields)
export const sendChatMessage = (fields) => createMessage(fields)
export const getChatMessage = (messageId) => findMessageById(messageId)
export const editChatMessage = (messageId, fields) => updateMessage(messageId, fields)
export const softDeleteChatMessage = (messageId) => deleteMessage(messageId)
export const openGroupConversation = (fields) => createGroupConversation(fields)
