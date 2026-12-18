import User from "../../models/user.model.js"

export const findSessionUser = (userId) =>
    User.findById(userId).select("+sessionVersion")

export const incrementSessionVersion = (userId) =>
    User.updateOne({ _id: userId }, { $inc: { sessionVersion: 1 } })

export const findUserForLogin = (userName) =>
    User.findOne({ userName }).select("+password +sessionVersion +passwordAuthEnabled +accountStatus")
