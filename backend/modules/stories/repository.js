import Story from "../../models/story.model.js"

export const findStoryById = (storyId) => Story.findById(storyId)
export const findStories = (filter = {}) => Story.find(filter)
export const createStory = (fields) => Story.create(fields)
export const addViewer = (storyId, userId) =>
    Story.findByIdAndUpdate(storyId, { $addToSet: { viewers: userId } }, { returnDocument: "after" })
export const deleteStory = (storyId) => Story.findByIdAndDelete(storyId)
