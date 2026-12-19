import express from "express"
import isAuth from "../../middlewares/isAuth.js"
import isRole from "../../middlewares/isRole.js"
import { validateBody, validateParams, validateQuery } from "../../middlewares/validate.js"
import { authLimiter } from "../../middlewares/rateLimit.js"
import {
    blockUser,
    createAppealController,
    createReportController,
    listAppealsController,
    listAuditLogsController,
    listRelationshipsController,
    listReportsController,
    moderateUserController,
    reviewReportController
} from "./controller.js"
import {
    adminActionSchema,
    adminTargetSchema,
    appealSchema,
    relationshipSchema,
    reportReviewSchema,
    reportSchema
} from "./schema.js"
import { z } from "zod"

const objectId = z.string().regex(/^[a-f\d]{24}$/i)
const reportParams = z.object({ reportId: objectId })

const safetyRouter = express.Router()

safetyRouter.get("/relationships", isAuth, authLimiter, listRelationshipsController)
safetyRouter.post("/report", isAuth, authLimiter, validateBody(reportSchema), createReportController)
safetyRouter.post("/block/:targetUserId", isAuth, authLimiter, validateParams(relationshipSchema), blockUser("blockedUsers"))
safetyRouter.delete("/block/:targetUserId", isAuth, validateParams(relationshipSchema), blockUser("blockedUsers"))
safetyRouter.post("/mute/:targetUserId", isAuth, authLimiter, validateParams(relationshipSchema), blockUser("mutedUsers"))
safetyRouter.delete("/mute/:targetUserId", isAuth, validateParams(relationshipSchema), blockUser("mutedUsers"))
safetyRouter.post("/restrict/:targetUserId", isAuth, authLimiter, validateParams(relationshipSchema), blockUser("restrictedUsers"))
safetyRouter.delete("/restrict/:targetUserId", isAuth, validateParams(relationshipSchema), blockUser("restrictedUsers"))
safetyRouter.post("/appeal", isAuth, authLimiter, validateBody(appealSchema), createAppealController)

safetyRouter.get("/admin/reports", isAuth, isRole("moderator", "admin"), listReportsController)
safetyRouter.patch("/admin/reports/:reportId", isAuth, isRole("moderator", "admin"), validateParams(reportParams), validateBody(reportReviewSchema), reviewReportController)
safetyRouter.get("/admin/appeals", isAuth, isRole("moderator", "admin"), listAppealsController)
safetyRouter.get("/admin/audit", isAuth, isRole("admin"), listAuditLogsController)
safetyRouter.post("/admin/users/:targetUserId/action", isAuth, isRole("moderator", "admin"), validateParams(adminTargetSchema), validateBody(adminActionSchema), moderateUserController)

export default safetyRouter
