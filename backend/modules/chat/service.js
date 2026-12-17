import {
    createConversation,
    createMessage,
    findConversation,
    findUserConversations
} from "./repository.js"

export const getConversation = (participants) => findConversation(participants)
export const getUserConversations = (userId) => findUserConversations(userId)
export const openConversation = (fields) => createConversation(fields)
export const sendChatMessage = (fields) => createMessage(fields)
