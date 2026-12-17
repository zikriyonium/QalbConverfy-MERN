import {
    createNotification,
    findNotificationsForReceiver,
    getNotification,
    markNotificationsAsRead
} from "./repository.js"
import { getSocketId, io } from "../../socket.js"

export const notifyUser = async ({ sender, receiver, type, message, post, loop }) => {
    const notification = await createNotification({
        sender,
        receiver,
        type,
        message,
        ...(post ? { post } : {}),
        ...(loop ? { loop } : {})
    })
    const populatedNotification = await getNotification(notification._id)
        .populate("sender receiver post loop")
    const receiverSocketId = getSocketId(receiver)
    if (receiverSocketId) {
        io.to(receiverSocketId).emit("newNotification", populatedNotification)
    }
    return populatedNotification
}

export const getNotificationsForUser = (receiverId) =>
    findNotificationsForReceiver(receiverId)
        .populate("sender receiver post loop")
        .sort({ createdAt: -1 })

export const markUserNotificationsAsRead = (receiverId, notificationIds) =>
    markNotificationsAsRead(receiverId, notificationIds)
