import express from "express"
import isAuth from "../middlewares/isAuth.js"

import { validateVideoUpload, videoUpload } from "../middlewares/multer.js"
import { comment, deleteComment, getAllLoops, like, uploadLoop } from "../controllers/loop.controllers.js"
import { validateBody, validateParams } from "../middlewares/validate.js"
import { commentSchema, loopCommentParamsSchema, loopParamsSchema, loopUploadSchema } from "../validation/schemas.js"



const loopRouter=express.Router()

loopRouter.post("/upload",isAuth,videoUpload.single("media"),validateVideoUpload,validateBody(loopUploadSchema),uploadLoop)
loopRouter.get("/getAll",isAuth,getAllLoops)
loopRouter.post("/like/:loopId",isAuth,validateParams(loopParamsSchema),like)
loopRouter.delete("/like/:loopId",isAuth,validateParams(loopParamsSchema),like)
loopRouter.post("/comment/:loopId",isAuth,validateParams(loopParamsSchema),validateBody(commentSchema),comment)
loopRouter.delete("/comment/:loopId/:commentId",isAuth,validateParams(loopCommentParamsSchema),deleteComment)

export default loopRouter