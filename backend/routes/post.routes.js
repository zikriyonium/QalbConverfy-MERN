import express from "express"
import isAuth from "../middlewares/isAuth.js"

import { upload, validateMediaUpload } from "../middlewares/multer.js"
import { comment, deleteComment, getAllPosts, like, saved, uploadPost } from "../controllers/post.controllers.js"
import { validateBody, validateParams } from "../middlewares/validate.js"
import { commentParamsSchema, commentSchema, postParamsSchema, postUploadSchema } from "../validation/schemas.js"


const postRouter=express.Router()

postRouter.post("/upload",isAuth,upload.single("media"),validateMediaUpload,validateBody(postUploadSchema),uploadPost)
postRouter.get("/getAll",isAuth,getAllPosts)
postRouter.post("/like/:postId",isAuth,validateParams(postParamsSchema),like)
postRouter.delete("/like/:postId",isAuth,validateParams(postParamsSchema),like)
postRouter.post("/saved/:postId",isAuth,validateParams(postParamsSchema),saved)
postRouter.delete("/saved/:postId",isAuth,validateParams(postParamsSchema),saved)
postRouter.post("/comment/:postId",isAuth,validateParams(postParamsSchema),validateBody(commentSchema),comment)
postRouter.delete("/comment/:postId/:commentId",isAuth,validateParams(commentParamsSchema),deleteComment)

export default postRouter