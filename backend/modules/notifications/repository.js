import Notification from "../../models/notification.model.js"

export const createNotification = (fields) => Notification.create(fields)
export const getNotification = (notificationId) => Notification.findById(notificationId)
export const findNotificationsForReceiver = (receiverId) =>
    Notification.find({ receiver: receiverId })
export const markNotificationsAsRead = (receiverId, notificationIds) =>
    Notification.updateMany(
        { _id: { $in: notificationIds }, receiver: receiverId },
        { $set: { isRead: true } }
    )
