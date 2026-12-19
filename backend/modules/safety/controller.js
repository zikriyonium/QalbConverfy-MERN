import {
    listAppeals,
    listAuditLogs,
    getRelationships,
    listReports,
    moderateUser,
    removeReportedContent,
    reviewReport,
    setRelationship,
    submitAppeal,
    submitReport
} from "./service.js"
import { sendServerError } from "../../utils/http.js"

export const createReportController = async (req, res) => {
    try {
        const report = await submitReport(req.userId, req.body)
        return res.status(201).json(report)
    } catch (error) {
        return sendServerError(res, error, "create-report")
    }
}

export const blockUser = (field) => async (req, res) => {
    try {
        await setRelationship(req.userId, field, req.params.targetUserId, req.method === "POST" ? "add" : "remove")
        return res.status(200).json({ message: req.method === "POST" ? "Added successfully" : "Removed successfully" })
    } catch (error) {
        return sendServerError(res, error, "update-relationship")
    }
}

export const listRelationshipsController = async (req, res) => {
    try {
        const relationships = await getRelationships(req.userId)
        if (!relationships) return res.status(404).json({ message: "User not found" })
        return res.status(200).json(relationships)
    } catch (error) {
        return sendServerError(res, error, "list-safety-relationships")
    }
}

export const listReportsController = async (req, res) => {
    try {
        return res.status(200).json(await listReports(req.query.status))
    } catch (error) {
        return sendServerError(res, error, "list-reports")
    }
}

export const reviewReportController = async (req, res) => {
    try {
        const report = await reviewReport(req.params.reportId, req.userId, req.body)
        if (!report) return res.status(404).json({ message: "Report not found" })
        if (req.body.status === "resolved" && req.body.removeContent === true) {
            await removeReportedContent(req.userId, report.targetType, report.targetId)
        }
        return res.status(200).json(report)
    } catch (error) {
        return sendServerError(res, error, "review-report")
    }
}

export const moderateUserController = async (req, res) => {
    try {
        const user = await moderateUser(req.userId, req.params.targetUserId, req.body.action, req.body.reason)
        if (!user) return res.status(404).json({ message: "User not found" })
        return res.status(200).json({ message: "Moderation action applied" })
    } catch (error) {
        return sendServerError(res, error, "moderate-user")
    }
}

export const createAppealController = async (req, res) => {
    try {
        const appeal = await submitAppeal(req.userId, req.body)
        return res.status(201).json(appeal)
    } catch (error) {
        return sendServerError(res, error, "create-appeal")
    }
}

export const listAppealsController = async (_req, res) => res.status(200).json(await listAppeals())
export const listAuditLogsController = async (_req, res) => res.status(200).json(await listAuditLogs())
