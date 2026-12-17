import express from "express"
import { comment, createUploadSignature, deleteComment, getAllPosts, like, saved, uploadPost } from "./controller.js"
import isAuth from "../../middlewares/isAuth.js"
import { upload, validateMediaUpload } from "../../middlewares/multer.js"
import { validateBody, validateParams, validateQuery } from "../../middlewares/validate.js"
import { authLimiter } from "../../middlewares/rateLimit.js"
import {
    commentParamsSchema,
    commentSchema,
    postParamsSchema,
    postUploadSchema,
    signedUploadSchema,
    postListQuerySchema
} from "./schema.js"

const postRouter = express.Router()

postRouter.post("/upload", isAuth, authLimiter, upload.single("media"), validateMediaUpload, validateBody(postUploadSchema), uploadPost)
postRouter.post("/upload/signature", isAuth, authLimiter, validateBody(signedUploadSchema), createUploadSignature)
postRouter.get("/getAll", isAuth, validateQuery(postListQuerySchema), getAllPosts)
postRouter.post("/like/:postId", isAuth, validateParams(postParamsSchema), like)
postRouter.delete("/like/:postId", isAuth, validateParams(postParamsSchema), like)
postRouter.post("/saved/:postId", isAuth, validateParams(postParamsSchema), saved)
postRouter.delete("/saved/:postId", isAuth, validateParams(postParamsSchema), saved)
postRouter.post("/comment/:postId", isAuth, validateParams(postParamsSchema), validateBody(commentSchema), comment)
postRouter.delete("/comment/:postId/:commentId", isAuth, validateParams(commentParamsSchema), deleteComment)

export default postRouter
