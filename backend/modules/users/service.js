import {
    addLoopToUser,
    addPostToUser,
    findFollowingIds,
    findUserById,
    findUserByUsername,
    setUserStory
} from "./repository.js"

export const getUser = (userId) => findUserById(userId)
export const getUserByUsername = (userName) => findUserByUsername(userName)
export const getFollowingUserIds = async (userId) => {
    const user = await findFollowingIds(userId)
    return user ? user.following : null
}
export const addPostToProfile = (userId, postId) => addPostToUser(userId, postId)
export const addLoopToProfile = (userId, loopId) => addLoopToUser(userId, loopId)
export const assignStoryToUser = (userId, storyId) => setUserStory(userId, storyId)
