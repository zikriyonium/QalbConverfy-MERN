import uploadOnCloudinary, { signUpload } from "../config/cloudinary.js"
import Post from "../models/post.model.js"
import User from "../models/user.model.js"
import { io } from "../socket.js"
import { sendServerError } from "../utils/http.js"
import { rm } from "node:fs/promises"
import { addPostToProfile, getUser } from "../modules/users/service.js"
import { notifyUser } from "../modules/notifications/service.js"
import {
    editPost as editPostRecord,
    getPost,
    getPostPage,
    getPosts,
    getPostsByHashtag,
    getTrendingPosts as getTrendingPostsRecord,
    publishPost,
    publishPostDraft,
    removePost
} from "../modules/posts/service.js"
import { cacheDelete, cacheGet, cacheSet } from "../shared/redis.js"

export const createUploadSignature = (req, res) => {
    try {
        return res.status(200).json(signUpload(req.userId, req.body.mediaType))
    } catch (error) {
        return sendServerError(res, error, "sign-cloudinary-upload")
    }
}

export const uploadPost = async (req, res) => {
    let stage = "validate"
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Media is required" })
        }

        const {
            caption, mediaType, altText, location, draft, hashtags, pollQuestion, pollOptions,
            zubaanOriginalLanguage, zubaanHindi, zubaanHinglish, zubaanUrdu,
            aiGenerated, originalCredit
        } = req.body
        const actualMediaType = req.file.mimetype.startsWith("video/") ? "video" : "image"
        if (mediaType !== actualMediaType) {
            await rm(req.file.path, { force: true })
            return res.status(400).json({ message: "Media type does not match the uploaded file" })
        }

        stage = "media-storage"
        const media = await uploadOnCloudinary(req.file.path)
        stage = "prepare-post"
        const parsedHashtags = [...new Set((hashtags || "").match(/#[a-zA-Z0-9_]+/g) || [])]
            .map((item) => item.slice(1).toLower())
        const parsedOptions = (pollOptions || "").split("|").map((text) => text.trim()).filter(Boolean).slice(0, 10)
        const mentionedNames = [...new Set((caption || "").match(/@[a-zA-Z0-9._-]+/g) || [])]
            .map((item) => item.slice(1))
        const mentionedUsers = await User.find({ userName: { $in: mentionedNames } }).select("_id")
        const post = await publishPost({
            caption,
            media,
            mediaType,
            mediaItems: [{ media, mediaType, altText: altText || "" }],
            location: location ? { name: location } : undefined,
            draft: Boolean(draft),
            hashtags: parsedHashtags,
            mentions: mentionedUsers.map((user) => user._id),
            author: req.userId
            ,poll: pollQuestion && parsedOptions.length >= 2 ? {
                question: pollQuestion,
                options: parsedOptions.map((text) => ({ text, voters: [] }))
            } : undefined,
            zubaan: zubaanOriginalLanguage ? {
                originalLanguage: zubaanOriginalLanguage,
                hindi: zubaanHindi,
                hinglish: zubaanHinglish,
                urdu: zubaanUrdu
            } : undefined,
            asliBadge: aiGenerated || originalCredit ? {
                enabled: true,
                aiGenerated: Boolean(aiGenerated),
                originalCredit
            } : undefined
        })
        stage = "link-post-to-profile"
        await addPostToProfile(req.userId, post._id)
        stage = "clear-feed-cache"
        await cacheDelete("feed:posts:v1")

        stage = "load-response"
        const populatedPost = await getPost(post._id)
            .populate("author", "name userName profileImage")
        return res.status(201).json(populatedPost)
    } catch (error) {
        return sendServerError(res, error, `upload-post:${stage}`)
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

export const editPost = async (req, res) => {
    try {
        const post = await getPost(req.params.postId)
        if (!post) return res.status(404).json({ message: "Post not found" })
        if (post.author.toString() !== req.userId.toString()) {
            return res.status(403).json({ message: "You cannot edit this post" })
        }
        const fields = {
            caption: req.body.caption,
            location: req.body.location ? { name: req.body.location } : undefined
        }
        if (req.body.altText && post.mediaItems?.length) {
            post.mediaItems[0].altText = req.body.altText
        }
        const updated = await editPostRecord(post._id, fields)
        if (!updated) return res.status(404).json({ message: "Post not found" })
        await cacheDelete("feed:posts:v1")
        await updated.populate("author", "name userName profileImage")
        return res.status(200).json(updated)
    } catch (error) {
        return sendServerError(res, error, "edit-post")
    }
}

export const deletePost = async (req, res) => {
    try {
        const post = await getPost(req.params.postId)
        if (!post) return res.status(404).json({ message: "Post not found" })
        if (post.author.toString() !== req.userId.toString()) {
            return res.status(403).json({ message: "You cannot delete this post" })
        }
        await removePost(post._id)
        await cacheDelete("feed:posts:v1")
        return res.status(200).json({ message: "Post deleted" })
    } catch (error) {
        return sendServerError(res, error, "delete-post")
    }
}

export const publishDraft = async (req, res) => {
    try {
        const post = await getPost(req.params.postId)
        if (!post) return res.status(404).json({ message: "Post not found" })
        if (post.author.toString() !== req.userId.toString()) {
            return res.status(403).json({ message: "You cannot publish this post" })
        }
        const updated = await publishPostDraft(post._id)
        await cacheDelete("feed:posts:v1")
        return res.status(200).json(updated)
    } catch (error) {
        return sendServerError(res, error, "publish-draft")
    }
}

export const recordPostView = async (req, res) => {
    try {
        const post = await getPost(req.params.postId)
        if (!post) return res.status(404).json({ message: "Post not found" })
        if (!post.views.some((id) => id.toString() === req.userId.toString())) {
            post.views.push(req.userId)
            await post.save()
        }
        return res.status(200).json({ views: post.views.length })
    } catch (error) {
        return sendServerError(res, error, "record-post-view")
    }
}

export const replyToComment = async (req, res) => {
    try {
        const post = await getPost(req.params.postId)
        if (!post) return res.status(404).json({ message: "Post not found" })
        const comment = post.comments.id(req.params.commentId)
        if (!comment) return res.status(404).json({ message: "Comment not found" })
        comment.replies.push({ author: req.userId, message: req.body.message })
        await post.save()
        await post.populate("comments.author", "name userName profileImage")
        await post.populate("comments.replies.author", "name userName profileImage")
        return res.status(201).json(post)
    } catch (error) {
        return sendServerError(res, error, "reply-post-comment")
    }
}

export const pinComment = async (req, res) => {
    try {
        const post = await getPost(req.params.postId)
        if (!post) return res.status(404).json({ message: "Post not found" })
        if (post.author.toString() !== req.userId.toString()) {
            return res.status(403).json({ message: "You cannot pin comments on this post" })
        }
        const comment = post.comments.id(req.params.commentId)
        if (!comment) return res.status(404).json({ message: "Comment not found" })
        comment.pinned = !comment.pinned
        await post.save()
        return res.status(200).json(post)
    } catch (error) {
        return sendServerError(res, error, "pin-post-comment")
    }
}

export const voteInPoll = async (req, res) => {
    try {
        const post = await getPost(req.params.postId)
        if (!post || !post.poll?.options?.length) return res.status(404).json({ message: "Poll not found" })
        if (post.poll.endsAt && post.poll.endsAt.getTime() < Date.now()) {
            return res.status(400).json({ message: "Poll has ended" })
        }
        if (req.body.optionIndex >= post.poll.options.length) {
            return res.status(400).json({ message: "Invalid poll option" })
        }
        for (const option of post.poll.options) {
            option.voters = option.voters.filter((id) => id.toString() !== req.userId.toString())
        }
        post.poll.options[req.body.optionIndex].voters.push(req.userId)
        await post.save()
        return res.status(200).json(post.poll)
    } catch (error) {
        return sendServerError(res, error, "vote-post-poll")
    }
}

export const getTrendingPosts = async (req, res) => {
    try {
        const posts = await getTrendingPostsRecord(req.validatedQuery?.limit || 20)
        return res.status(200).json(posts)
    } catch (error) {
        return sendServerError(res, error, "get-trending-posts")
    }
}

export const getExplorePosts = async (req, res) => {
    try {
        const posts = await getPostsByHashtag(req.validatedQuery?.hashtag, req.validatedQuery?.limit || 20)
        return res.status(200).json(posts)
    } catch (error) {
        return sendServerError(res, error, "get-explore-posts")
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
