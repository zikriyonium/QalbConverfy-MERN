import express from "express"
import { getAllNotifications, markAsRead } from "./controller.js"
import isAuth from "../../middlewares/isAuth.js"
import { validateBody } from "../../middlewares/validate.js"
import { markAsReadSchema } from "./schema.js"

const notificationRouter = express.Router()

notificationRouter.get("/", isAuth, getAllNotifications)
notificationRouter.post("/read", isAuth, validateBody(markAsReadSchema), markAsRead)

export default notificationRouter
