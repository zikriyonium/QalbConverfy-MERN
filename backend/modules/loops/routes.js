import express from "express"
import { comment, deleteComment, getAllLoops, like, uploadLoop } from "./controller.js"
import isAuth from "../../middlewares/isAuth.js"
import { validateVideoUpload, videoUpload } from "../../middlewares/multer.js"
import { validateBody, validateParams, validateQuery } from "../../middlewares/validate.js"
import { authLimiter } from "../../middlewares/rateLimit.js"
import {
    commentSchema,
    loopCommentParamsSchema,
    loopListQuerySchema,
    loopParamsSchema,
    loopUploadSchema
} from "./schema.js"

const loopRouter = express.Router()

loopRouter.post("/upload", isAuth, authLimiter, videoUpload.single("media"), validateVideoUpload, validateBody(loopUploadSchema), uploadLoop)
loopRouter.get("/getAll", isAuth, validateQuery(loopListQuerySchema), getAllLoops)
loopRouter.post("/like/:loopId", isAuth, validateParams(loopParamsSchema), like)
loopRouter.delete("/like/:loopId", isAuth, validateParams(loopParamsSchema), like)
loopRouter.post("/comment/:loopId", isAuth, validateParams(loopParamsSchema), validateBody(commentSchema), comment)
loopRouter.delete("/comment/:loopId/:commentId", isAuth, validateParams(loopCommentParamsSchema), deleteComment)

export default loopRouter
