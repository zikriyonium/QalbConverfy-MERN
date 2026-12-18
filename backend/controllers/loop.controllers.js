import uploadOnCloudinary from "../config/cloudinary.js"
import { io } from "../socket.js"
import { sendServerError } from "../utils/http.js"
import { addLoopToProfile } from "../modules/users/service.js"
import { notifyUser } from "../modules/notifications/service.js"
import { getLoop, getLoopPage, getLoops, publishLoop } from "../modules/loops/service.js"
import { cacheDelete, cacheGet, cacheSet } from "../shared/redis.js"

export const uploadLoop = async (req, res) => {
    let stage = "validate"
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Media is required" })
        }

        stage = "media-storage"
        const media = await uploadOnCloudinary(req.file.path)
        stage = "save-loop"
        const loop = await publishLoop({
            caption: req.body.caption,
            media,
            author: req.userId
        })
        stage = "link-loop-to-profile"
        await addLoopToProfile(req.userId, loop._id)
        stage = "clear-feed-cache"
        await cacheDelete("feed:loops:v1")
        stage = "load-response"
        const populatedLoop = await getLoop(loop._id)
            .populate("author", "name userName profileImage")
        return res.status(201).json(populatedLoop)
    } catch (error) {
        return sendServerError(res, error, `upload-loop:${stage}`)
    }
}

export const like = async (req, res) => {
    try {
        const loop = await getLoop(req.params.loopId)
        if (!loop) {
            return res.status(404).json({ message: "Loop not found" })
        }

        const userId = req.userId.toString()
        const alreadyLiked = loop.likes.some((id) => id.toString() === userId)
        const shouldLike = req.method === "POST"

        if (shouldLike && !alreadyLiked) {
            loop.likes.push(req.userId)
            if (loop.author.toString() !== userId) {
                await notifyUser({
                    sender: req.userId,
                    receiver: loop.author,
                    type: "like",
                    loop: loop._id,
                    message: "liked your loop"
                })
            }
        } else if (!shouldLike && alreadyLiked) {
            loop.likes = loop.likes.filter((id) => id.toString() !== userId)
        }

        await loop.save()
        await cacheDelete("feed:loops:v1")
        await loop.populate("author", "name userName profileImage")
        io.emit("likedLoop", { loopId: loop._id, likes: loop.likes })
        return res.status(200).json(loop)
    } catch (error) {
        return sendServerError(res, error, "like-loop")
    }
}

export const comment = async (req, res) => {
    try {
        const loop = await getLoop(req.params.loopId)
        if (!loop) {
            return res.status(404).json({ message: "Loop not found" })
        }

        loop.comments.push({ author: req.userId, message: req.body.message })
        if (loop.author.toString() !== req.userId.toString()) {
            await notifyUser({
                sender: req.userId,
                receiver: loop.author,
                type: "comment",
                loop: loop._id,
                message: "commented on your loop"
            })
        }

        await loop.save()
        await cacheDelete("feed:loops:v1")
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
        const loop = await getLoop(req.params.loopId)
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
        await cacheDelete("feed:loops:v1")
        await loop.populate("comments.author", "name userName profileImage")
        io.emit("commentedLoop", { loopId: loop._id, comments: loop.comments })
        return res.status(200).json(loop)
    } catch (error) {
        return sendServerError(res, error, "delete-loop-comment")
    }
}

export const getAllLoops = async (req, res) => {
    try {
        if (req.validatedQuery?.limit || req.validatedQuery?.cursor) {
            const page = await getLoopPage(
                req.validatedQuery.cursor,
                req.validatedQuery.limit || 20
            )
            return res.status(200).json(page)
        }

        const cachedLoops = await cacheGet("feed:loops:v1")
        if (cachedLoops) {
            return res.status(200).json(cachedLoops)
        }

        const loops = await getLoops({})
            .populate("author", "name userName profileImage")
            .populate("comments.author", "name userName profileImage")
        await cacheSet("feed:loops:v1", loops.map((loop) => loop.toObject()), 15)
        return res.status(200).json(loops)
    } catch (error) {
        return sendServerError(res, error, "get-loops")
    }
}
