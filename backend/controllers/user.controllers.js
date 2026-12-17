import uploadOnCloudinary from "../config/cloudinary.js"
import User from "../models/user.model.js"
import {
    getNotificationsForUser,
    markUserNotificationsAsRead,
    notifyUser
} from "../modules/notifications/service.js"
import { sendServerError } from "../utils/http.js"

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

export const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.userId)
            .populate("posts loops posts.author posts.comments.author story following")
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        return res.status(200).json(user)
    } catch (error) {
        return sendServerError(res, error, "get-current-user")
    }
}

export const suggestedUsers = async (req, res) => {
    try {
        const users = await User.find({ _id: { $ne: req.userId } })
        return res.status(200).json(users)
    } catch (error) {
        return sendServerError(res, error, "suggested-users")
    }
}

export const editProfile = async (req, res) => {
    try {
        const { name, userName, bio, profession, gender } = req.body
        const user = await User.findById(req.userId)
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        const existingUser = await User.findOne({ userName, _id: { $ne: req.userId } }).select("_id")
        if (existingUser) {
            return res.status(409).json({ message: "Username already exists" })
        }

        if (req.file) {
            user.profileImage = await uploadOnCloudinary(req.file.path)
        }
        user.name = name
        user.userName = userName
        user.bio = bio
        user.profession = profession
        user.gender = gender
        await user.save()

        return res.status(200).json(user)
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: "Username already exists" })
        }
        return sendServerError(res, error, "edit-profile")
    }
}

export const getProfile = async (req, res) => {
    try {
        const user = await User.findOne({ userName: req.params.userName })
            .populate("posts loops followers following")
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        return res.status(200).json(user)
    } catch (error) {
        return sendServerError(res, error, "get-profile")
    }
}

export const follow = async (req, res) => {
    try {
        const targetUserId = req.params.targetUserId
        if (req.userId === targetUserId) {
            return res.status(400).json({ message: "You cannot follow yourself" })
        }

        const [currentUser, targetUser] = await Promise.all([
            User.findById(req.userId),
            User.findById(targetUserId)
        ])
        if (!currentUser || !targetUser) {
            return res.status(404).json({ message: "User not found" })
        }

        const isFollowing = currentUser.following.some((id) => id.toString() === targetUserId)
        const shouldFollow = req.method === "POST"

        if (shouldFollow && !isFollowing) {
            currentUser.following.push(targetUserId)
            targetUser.followers.push(req.userId)
            await notifyUser({
                sender: currentUser._id,
                receiver: targetUser._id,
                type: "follow",
                message: "started following you"
            })
        } else if (!shouldFollow && isFollowing) {
            currentUser.following = currentUser.following.filter((id) => id.toString() !== targetUserId)
            targetUser.followers = targetUser.followers.filter(
                (id) => id.toString() !== req.userId.toString()
            )
        }

        await Promise.all([currentUser.save(), targetUser.save()])
        return res.status(200).json({
            following: shouldFollow,
            message: shouldFollow ? "Followed successfully" : "Unfollowed successfully"
        })
    } catch (error) {
        return sendServerError(res, error, "follow-user")
    }
}

export const followingList = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("following")
        return res.status(200).json(user?.following || [])
    } catch (error) {
        return sendServerError(res, error, "following-list")
    }
}

export const search = async (req, res) => {
    try {
        const searchPattern = new RegExp(escapeRegex(req.validatedQuery.keyWord), "i")
        const users = await User.find({
            _id: { $ne: req.userId },
            $or: [
                { userName: searchPattern },
                { name: searchPattern }
            ]
        })
        return res.status(200).json(users)
    } catch (error) {
        return sendServerError(res, error, "search-users")
    }
}

export const getAllNotifications = async (req, res) => {
    try {
        const notifications = await getNotificationsForUser(req.userId)
        return res.status(200).json(notifications)
    } catch (error) {
        return sendServerError(res, error, "get-notifications")
    }
}

export const markAsRead = async (req, res) => {
    try {
        const notificationIds = req.body.notificationId
        const ids = Array.isArray(notificationIds) ? notificationIds : [notificationIds]
        await markUserNotificationsAsRead(req.userId, ids)
        return res.status(200).json({ message: "Marked as read" })
    } catch (error) {
        return sendServerError(res, error, "mark-notifications-read")
    }
}
