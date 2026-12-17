import uploadOnCloudinary from "../config/cloudinary.js"
import Story from "../models/story.model.js"
import User from "../models/user.model.js"
import { sendServerError } from "../utils/http.js"
import { rm } from "node:fs/promises"

export const uploadStory = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Media is required" })
        }

        const actualMediaType = req.file.mimetype.startsWith("video/") ? "video" : "image"
        if (req.body.mediaType !== actualMediaType) {
            await rm(req.file.path, { force: true })
            return res.status(400).json({ message: "Media type does not match the uploaded file" })
        }

        const user = await User.findById(req.userId)
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        const media = await uploadOnCloudinary(req.file.path)
        const story = await Story.create({
            author: req.userId,
            mediaType: actualMediaType,
            media
        })

        if (user.story) {
            await Story.findByIdAndDelete(user.story)
        }
        user.story = story._id
        await user.save()

        const populatedStory = await Story.findById(story._id)
            .populate("author", "name userName profileImage")
            .populate("viewers", "name userName profileImage")
        return res.status(201).json(populatedStory)
    } catch (error) {
        return sendServerError(res, error, "upload-story")
    }
}

export const viewStory = async (req, res) => {
    try {
        const story = await Story.findByIdAndUpdate(
            req.params.storyId,
            { $addToSet: { viewers: req.userId } },
            { new: true }
        )
        if (!story) {
            return res.status(404).json({ message: "Story not found" })
        }

        const populatedStory = await Story.findById(story._id)
            .populate("author", "name userName profileImage")
            .populate("viewers", "name userName profileImage")
        return res.status(200).json(populatedStory)
    } catch (error) {
        return sendServerError(res, error, "view-story")
    }
}

export const getStoryByUserName = async (req, res) => {
    try {
        const user = await User.findOne({ userName: req.params.userName }).select("_id")
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        const stories = await Story.find({ author: user._id })
            .populate("viewers author", "name userName profileImage")
        return res.status(200).json(stories)
    } catch (error) {
        return sendServerError(res, error, "get-stories-by-username")
    }
}

export const getAllStories = async (req, res) => {
    try {
        const currentUser = await User.findById(req.userId).select("following")
        if (!currentUser) {
            return res.status(404).json({ message: "User not found" })
        }

        const stories = await Story.find({ author: { $in: currentUser.following } })
            .populate("viewers author", "name userName profileImage")
            .sort({ createdAt: -1 })
        return res.status(200).json(stories)
    } catch (error) {
        return sendServerError(res, error, "get-stories")
    }
}
