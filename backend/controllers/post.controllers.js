import uploadOnCloudinary from "../config/cloudinary.js"
import Notification from "../models/notification.model.js"
import Post from "../models/post.model.js"
import User from "../models/user.model.js"
import { getSocketId, io } from "../socket.js"
import { sendServerError } from "../utils/http.js"
import { rm } from "node:fs/promises"

export const uploadPost = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Media is required" })
        }

        const { caption, mediaType } = req.body
        const actualMediaType = req.file.mimetype.startsWith("video/") ? "video" : "image"
        if (mediaType !== actualMediaType) {
            await rm(req.file.path, { force: true })
            return res.status(400).json({ message: "Media type does not match the uploaded file" })
        }

        const media = await uploadOnCloudinary(req.file.path)
        const post = await Post.create({
            caption,
            media,
            mediaType,
            author: req.userId
        })
        await User.findByIdAndUpdate(req.userId, { $push: { posts: post._id } })

        const populatedPost = await Post.findById(post._id)
            .populate("author", "name userName profileImage")
        return res.status(201).json(populatedPost)
    } catch (error) {
        return sendServerError(res, error, "upload-post")
    }
}

export const getAllPosts = async (req, res) => {
    try {
        const posts = await Post.find({})
            .populate("author", "name userName profileImage")
            .populate("comments.author", "name userName profileImage")
            .sort({ createdAt: -1 })
        return res.status(200).json(posts)
    } catch (error) {
        return sendServerError(res, error, "get-posts")
    }
}

export const like = async (req, res) => {
    try {
        const post = await Post.findById(req.params.postId)
        if (!post) {
            return res.status(404).json({ message: "Post not found" })
        }

        const userId = req.userId.toString()
        const alreadyLiked = post.likes.some((id) => id.toString() === userId)
        const shouldLike = req.method === "POST"

        if (shouldLike && !alreadyLiked) {
            post.likes.push(req.userId)
            if (post.author.toString() !== userId) {
                const notification = await Notification.create({
                    sender: req.userId,
                    receiver: post.author,
                    type: "like",
                    post: post._id,
                    message: "liked your post"
                })
                const populatedNotification = await Notification.findById(notification._id)
                    .populate("sender receiver post")
                const receiverSocketId = getSocketId(post.author)
                if (receiverSocketId) {
                    io.to(receiverSocketId).emit("newNotification", populatedNotification)
                }
            }
        } else if (!shouldLike && alreadyLiked) {
            post.likes = post.likes.filter((id) => id.toString() !== userId)
        }

        await post.save()
        await post.populate("author", "name userName profileImage")
        io.emit("likedPost", { postId: post._id, likes: post.likes })
        return res.status(200).json(post)
    } catch (error) {
        return sendServerError(res, error, "like-post")
    }
}

export const comment = async (req, res) => {
    try {
        const post = await Post.findById(req.params.postId)
        if (!post) {
            return res.status(404).json({ message: "Post not found" })
        }

        post.comments.push({ author: req.userId, message: req.body.message })
        if (post.author.toString() !== req.userId.toString()) {
            const notification = await Notification.create({
                sender: req.userId,
                receiver: post.author,
                type: "comment",
                post: post._id,
                message: "commented on your post"
            })
            const populatedNotification = await Notification.findById(notification._id)
                .populate("sender receiver post")
            const receiverSocketId = getSocketId(post.author)
            if (receiverSocketId) {
                io.to(receiverSocketId).emit("newNotification", populatedNotification)
            }
        }

        await post.save()
        await post.populate("author", "name userName profileImage")
        await post.populate("comments.author", "name userName profileImage")
        io.emit("commentedPost", { postId: post._id, comments: post.comments })
        return res.status(201).json(post)
    } catch (error) {
        return sendServerError(res, error, "comment-post")
    }
}

export const deleteComment = async (req, res) => {
    try {
        const post = await Post.findById(req.params.postId)
        if (!post) {
            return res.status(404).json({ message: "Post not found" })
        }

        const comment = post.comments.id(req.params.commentId)
        if (!comment) {
            return res.status(404).json({ message: "Comment not found" })
        }

        const isCommentAuthor = comment.author.toString() === req.userId.toString()
        const isPostOwner = post.author.toString() === req.userId.toString()
        if (!isCommentAuthor && !isPostOwner) {
            return res.status(403).json({ message: "You cannot delete this comment" })
        }

        comment.deleteOne()
        await post.save()
        await post.populate("comments.author", "name userName profileImage")
        io.emit("commentedPost", { postId: post._id, comments: post.comments })
        return res.status(200).json(post)
    } catch (error) {
        return sendServerError(res, error, "delete-post-comment")
    }
}

export const saved = async (req, res) => {
    try {
        const postId = req.params.postId
        const [user, postExists] = await Promise.all([
            User.findById(req.userId),
            Post.exists({ _id: postId })
        ])
        if (!user || !postExists) {
            return res.status(404).json({ message: "Post not found" })
        }

        const hasSaved = user.saved.some((id) => id.toString() === postId)
        if (req.method === "POST" && !hasSaved) {
            user.saved.push(postId)
        } else if (req.method === "DELETE" && hasSaved) {
            user.saved = user.saved.filter((id) => id.toString() !== postId)
        }

        await user.save()
        await user.populate("saved")
        return res.status(200).json(user)
    } catch (error) {
        return sendServerError(res, error, "save-post")
    }
}
