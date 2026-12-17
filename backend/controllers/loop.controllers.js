import uploadOnCloudinary from "../config/cloudinary.js"
import Loop from "../models/loop.model.js"
import Notification from "../models/notification.model.js"
import User from "../models/user.model.js"
import { getSocketId, io } from "../socket.js"
import { sendServerError } from "../utils/http.js"

export const uploadLoop = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Media is required" })
        }

        const media = await uploadOnCloudinary(req.file.path)
        const loop = await Loop.create({
            caption: req.body.caption,
            media,
            author: req.userId
        })
        await User.findByIdAndUpdate(req.userId, { $push: { loops: loop._id } })
        const populatedLoop = await Loop.findById(loop._id)
            .populate("author", "name userName profileImage")
        return res.status(201).json(populatedLoop)
    } catch (error) {
        return sendServerError(res, error, "upload-loop")
    }
}

export const like = async (req, res) => {
    try {
        const loop = await Loop.findById(req.params.loopId)
        if (!loop) {
            return res.status(404).json({ message: "Loop not found" })
        }

        const userId = req.userId.toString()
        const alreadyLiked = loop.likes.some((id) => id.toString() === userId)
        const shouldLike = req.method === "POST"

        if (shouldLike && !alreadyLiked) {
            loop.likes.push(req.userId)
            if (loop.author.toString() !== userId) {
                const notification = await Notification.create({
                    sender: req.userId,
                    receiver: loop.author,
                    type: "like",
                    loop: loop._id,
                    message: "liked your loop"
                })
                const populatedNotification = await Notification.findById(notification._id)
                    .populate("sender receiver loop")
                const receiverSocketId = getSocketId(loop.author)
                if (receiverSocketId) {
                    io.to(receiverSocketId).emit("newNotification", populatedNotification)
                }
            }
        } else if (!shouldLike && alreadyLiked) {
            loop.likes = loop.likes.filter((id) => id.toString() !== userId)
        }

        await loop.save()
        await loop.populate("author", "name userName profileImage")
        io.emit("likedLoop", { loopId: loop._id, likes: loop.likes })
        return res.status(200).json(loop)
    } catch (error) {
        return sendServerError(res, error, "like-loop")
    }
}

export const comment = async (req, res) => {
    try {
        const loop = await Loop.findById(req.params.loopId)
        if (!loop) {
            return res.status(404).json({ message: "Loop not found" })
        }

        loop.comments.push({ author: req.userId, message: req.body.message })
        if (loop.author.toString() !== req.userId.toString()) {
            const notification = await Notification.create({
                sender: req.userId,
                receiver: loop.author,
                type: "comment",
                loop: loop._id,
                message: "commented on your loop"
            })
            const populatedNotification = await Notification.findById(notification._id)
                .populate("sender receiver loop")
            const receiverSocketId = getSocketId(loop.author)
            if (receiverSocketId) {
                io.to(receiverSocketId).emit("newNotification", populatedNotification)
            }
        }

        await loop.save()
        await loop.populate("author", "name userName profileImage")
        await loop.populate("comments.author", "name userName profileImage")
        io.emit("commentedLoop", { loopId: loop._id, comments: loop.comments })
        return res.status(201).json(loop)
    } catch (error) {
        return sendServerError(res, error, "comment-loop")
    }
}

export const deleteComment = async (req, res) => {
    try {
        const loop = await Loop.findById(req.params.loopId)
        if (!loop) {
            return res.status(404).json({ message: "Loop not found" })
        }

        const comment = loop.comments.id(req.params.commentId)
        if (!comment) {
            return res.status(404).json({ message: "Comment not found" })
        }

        const isCommentAuthor = comment.author.toString() === req.userId.toString()
        const isLoopOwner = loop.author.toString() === req.userId.toString()
        if (!isCommentAuthor && !isLoopOwner) {
            return res.status(403).json({ message: "You cannot delete this comment" })
        }

        comment.deleteOne()
        await loop.save()
        await loop.populate("comments.author", "name userName profileImage")
        io.emit("commentedLoop", { loopId: loop._id, comments: loop.comments })
        return res.status(200).json(loop)
    } catch (error) {
        return sendServerError(res, error, "delete-loop-comment")
    }
}

export const getAllLoops = async (req, res) => {
    try {
        const loops = await Loop.find({})
            .populate("author", "name userName profileImage")
            .populate("comments.author", "name userName profileImage")
        return res.status(200).json(loops)
    } catch (error) {
        return sendServerError(res, error, "get-loops")
    }
}
