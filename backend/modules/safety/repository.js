import User from "../../models/user.model.js"
import Post from "../../models/post.model.js"
import Loop from "../../models/loop.model.js"
import Story from "../../models/story.model.js"
import { Appeal, AuditLog, Report } from "../../models/safety.model.js"

export const findUserForSafety = (userId) => User.findById(userId).select("+role +accountStatus")
export const findUserRelationships = (userId) =>
    User.findById(userId)
        .select("+blockedUsers +mutedUsers +restrictedUsers")
        .populate("blockedUsers", "name userName profileImage")
        .populate("mutedUsers", "name userName profileImage")
        .populate("restrictedUsers", "name userName profileImage")
        .lean()
export const updateRelationship = (userId, field, targetUserId, action) =>
    action === "add"
        ? User.findByIdAndUpdate(userId, { $addToSet: { [field]: targetUserId } }, { returnDocument: "after" })
        : User.findByIdAndUpdate(userId, { $pull: { [field]: targetUserId } }, { returnDocument: "after" })
export const createReport = (data) => Report.create(data)
export const getReports = (status) => Report.find(status ? { status } : {}).sort({ createdAt: -1 }).limit(200)
export const getReport = (reportId) => Report.findById(reportId)
export const updateReport = (reportId, data) => Report.findByIdAndUpdate(reportId, data, { returnDocument: "after" })
export const createAppeal = (data) => Appeal.create(data)
export const getAppeals = () => Appeal.find({}).sort({ createdAt: -1 }).limit(200)
export const createAuditLog = (data) => AuditLog.create(data)
export const getAuditLogs = () => AuditLog.find({}).sort({ createdAt: -1 }).limit(500)
export const updateUserStatus = (userId, accountStatus) =>
    User.findByIdAndUpdate(userId, { $set: { accountStatus } }, { returnDocument: "after" }).select("+accountStatus")
export const removeTargetContent = async (targetType, targetId) => {
    if (targetType === "post") return Post.findByIdAndDelete(targetId)
    if (targetType === "loop") return Loop.findByIdAndDelete(targetId)
    if (targetType === "story") return Story.findByIdAndDelete(targetId)
    if (targetType === "comment") return null
    if (targetType === "user") return User.findByIdAndUpdate(targetId, { $set: { accountStatus: "banned" } })
    return null
}
