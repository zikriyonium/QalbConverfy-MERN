import User from "../../models/user.model.js"

export const findUserById = (userId) => User.findById(userId)
export const findUserByUsername = (userName) => User.findOne({ userName })
export const findFollowingIds = (userId) => User.findById(userId).select("following")
export const addPostToUser = (userId, postId) =>
    User.findByIdAndUpdate(userId, { $addToSet: { posts: postId } })
export const addLoopToUser = (userId, loopId) =>
    User.findByIdAndUpdate(userId, { $addToSet: { loops: loopId } })
export const setUserStory = (userId, storyId) =>
    User.findByIdAndUpdate(userId, { $set: { story: storyId } })
