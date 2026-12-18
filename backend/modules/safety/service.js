import {
    createAppeal,
    createAuditLog,
    createReport,
    findUserForSafety,
    getAppeals,
    getAuditLogs,
    getReport,
    getReports,
    removeTargetContent,
    updateRelationship,
    updateReport,
    updateUserStatus
} from "./repository.js"

export const setRelationship = (userId, field, targetUserId, action) =>
    updateRelationship(userId, field, targetUserId, action)
export const submitReport = (reporter, data) => createReport({ ...data, reporter })
export const listReports = (status) => getReports(status)
export const reviewReport = async (reportId, reviewer, data) => {
    const report = await updateReport(reportId, { ...data, reviewedBy: reviewer })
    if (report) await createAuditLog({
        actor: reviewer,
        action: "review_report",
        targetType: "report",
        targetId: report._id,
        metadata: { status: data.status }
    })
    return report
}
export const submitAppeal = (userId, data) => createAppeal({ ...data, user: userId, report: data.reportId })
export const listAppeals = () => getAppeals()
export const listAuditLogs = () => getAuditLogs()
export const moderateUser = async (actor, targetUserId, action, reason) => {
    const accountStatus = action === "restore" ? "active" : action === "ban" ? "banned" : "suspended"
    const user = await updateUserStatus(targetUserId, accountStatus)
    if (!user) return null
    await createAuditLog({
        actor,
        action: `user_${action}`,
        targetType: "user",
        targetId: targetUserId,
        metadata: { reason, accountStatus }
    })
    return user
}
export const removeReportedContent = async (actor, targetType, targetId) => {
    const removed = await removeTargetContent(targetType, targetId)
    await createAuditLog({
        actor,
        action: "remove_content",
        targetType,
        targetId,
        metadata: { removed: Boolean(removed) }
    })
    return removed
}
export const getSafetyUser = (userId) => findUserForSafety(userId)
