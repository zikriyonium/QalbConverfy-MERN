import uploadOnCloudinary from "../config/cloudinary.js"
import { sendServerError } from "../utils/http.js"
import { rm } from "node:fs/promises"
import { assignStoryToUser, getUser, getUserByUsername, getFollowingUserIds } from "../modules/users/service.js"
import { getStories, getStory, publishStory, recordStoryView, removeStory } from "../modules/stories/service.js"

export const uploadStory = async (req, res) => {
    let stage = "validate"
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Media is required" })
        }

        const actualMediaType = req.file.mimetype.startsWith("video/") ? "video" : "image"
        if (req.body.mediaType !== actualMediaType) {
            await rm(req.file.path, { force: true })
            return res.status(400).json({ message: "Media type does not match the uploaded file" })
        }

        const user = await getUser(req.userId)
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        stage = "media-storage"
        const media = await uploadOnCloudinary(req.file.path)
        stage = "save-story"
        const story = await publishStory({
            author: req.userId,
            mediaType: actualMediaType,
            media
        })

        if (user.story) {
            stage = "replace-previous-story"
            await removeStory(user.story)
        }
        stage = "link-story-to-profile"
        await assignStoryToUser(user._id, story._id)

        stage = "load-response"
        const populatedStory = await getStory(story._id)
            .populate("author", "name userName profileImage")
            .populate("viewers", "name userName profileImage")
        return res.status(201).json(populatedStory)
    } catch (error) {
        return sendServerError(res, error, `upload-story:${stage}`)
    }
}

export const viewStory = async (req, res) => {
    try {
        const story = await recordStoryView(req.params.storyId, req.userId)
        if (!story) {
            return res.status(404).json({ message: "Story not found" })
        }

        const populatedStory = await getStory(story._id)
            .populate("author", "name userName profileImage")
            .populate("viewers", "name userName profileImage")
        return res.status(200).json(populatedStory)
    } catch (error) {
        return sendServerError(res, error, "view-story")
    }
}

export const getStoryByUserName = async (req, res) => {
    try {
        const user = await getUserByUsername(req.params.userName).select("_id")
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        const stories = await getStories({ author: user._id })
            .populate("viewers author", "name userName profileImage")
        return res.status(200).json(stories)
    } catch (error) {
        return sendServerError(res, error, "get-stories-by-username")
    }
}

export const getAllStories = async (req, res) => {
    try {
        const followingIds = await getFollowingUserIds(req.userId)
        if (!followingIds) {
            return res.status(404).json({ message: "User not found" })
        }

        const stories = await getStories({ author: { $in: followingIds } })
            .populate("viewers author", "name userName profileImage")
            .sort({ createdAt: -1 })
        return res.status(200).json(stories)
    } catch (error) {
        return sendServerError(res, error, "get-stories")
    }
}
