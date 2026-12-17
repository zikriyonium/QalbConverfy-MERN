import uploadOnCloudinary, { signUpload } from "../config/cloudinary.js"
import Post from "../models/post.model.js"
import { io } from "../socket.js"
import { sendServerError } from "../utils/http.js"
import { rm } from "node:fs/promises"
import { addPostToProfile, getUser } from "../modules/users/service.js"
import { notifyUser } from "../modules/notifications/service.js"
import { getPost, getPostPage, getPosts, publishPost } from "../modules/posts/service.js"
import { cacheDelete, cacheGet, cacheSet } from "../shared/redis.js"

export const createUploadSignature = (req, res) => {
    try {
        return res.status(200).json(signUpload(req.userId, req.body.mediaType))
    } catch (error) {
        return sendServerError(res, error, "sign-cloudinary-upload")
    }
}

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
        const post = await publishPost({
            caption,
            media,
            mediaType,
            author: req.userId
        })
        await addPostToProfile(req.userId, post._id)
        await cacheDelete("feed:posts:v1")

        const populatedPost = await getPost(post._id)
            .populate("author", "name userName profileImage")
        return res.status(201).json(populatedPost)
    } catch (error) {
        return sendServerError(res, error, "upload-post")
    }
}

export const getAllPosts = async (req, res) => {
    try {
        if (req.validatedQuery?.limit || req.validatedQuery?.cursor) {
            const page = await getPostPage(
                req.validatedQuery.cursor,
                req.validatedQuery.limit || 20
            )
            return res.status(200).json(page)
        }

        const cachedPosts = await cacheGet("feed:posts:v1")
        if (cachedPosts) {
            return res.status(200).json(cachedPosts)
        }

        const posts = await getPosts({})
            .populate("author", "name userName profileImage")
            .populate("comments.author", "name userName profileImage")
            .sort({ createdAt: -1 })
        await cacheSet("feed:posts:v1", posts.map((post) => post.toObject()), 15)
        return res.status(200).json(posts)
    } catch (error) {
        return sendServerError(res, error, "get-posts")
    }
}

export const like = async (req, res) => {
    try {
        const post = await getPost(req.params.postId)
        if (!post) {
            return res.status(404).json({ message: "Post not found" })
        }

        const userId = req.userId.toString()
        const alreadyLiked = post.likes.some((id) => id.toString() === userId)
        const shouldLike = req.method === "POST"

        if (shouldLike && !alreadyLiked) {
            post.likes.push(req.userId)
            if (post.author.toString() !== userId) {
                await notifyUser({
                    sender: req.userId,
                    receiver: post.author,
                    type: "like",
                    post: post._id,
                    message: "liked your post"
                })
            }
        } else if (!shouldLike && alreadyLiked) {
            post.likes = post.likes.filter((id) => id.toString() !== userId)
        }

        await post.save()
        await cacheDelete("feed:posts:v1")
        await post.populate("author", "name userName profileImage")
        io.emit("likedPost", { postId: post._id, likes: post.likes })
        return res.status(200).json(post)
    } catch (error) {
        return sendServerError(res, error, "like-post")
    }
}

export const comment = async (req, res) => {
    try {
        const post = await getPost(req.params.postId)
        if (!post) {
            return res.status(404).json({ message: "Post not found" })
        }

        post.comments.push({ author: req.userId, message: req.body.message })
        if (post.author.toString() !== req.userId.toString()) {
            await notifyUser({
                sender: req.userId,
                receiver: post.author,
                type: "comment",
                post: post._id,
                message: "commented on your post"
            })
        }

        await post.save()
        await cacheDelete("feed:posts:v1")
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
        const post = await getPost(req.params.postId)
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
        await cacheDelete("feed:posts:v1")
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
            getUser(req.userId),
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
