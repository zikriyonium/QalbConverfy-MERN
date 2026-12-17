import {
    addViewer,
    createStory,
    deleteStory,
    findStories,
    findStoryById
} from "./repository.js"

export const getStory = (storyId) => findStoryById(storyId)
export const getStories = (filter) => findStories(filter)
export const publishStory = (fields) => createStory(fields)
export const recordStoryView = (storyId, userId) => addViewer(storyId, userId)
export const removeStory = (storyId) => deleteStory(storyId)
