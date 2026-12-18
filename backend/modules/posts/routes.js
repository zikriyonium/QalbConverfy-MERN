import express from "express"
import {
    comment,
    createUploadSignature,
    deleteComment,
    deletePost,
    editPost,
    getAllPosts,
    getExplorePosts,
    getTrendingPosts,
    like,
    pinComment,
    publishDraft,
    recordPostView,
    replyToComment,
    saved,
    uploadPost,
    voteInPoll
} from "./controller.js"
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
    postListQuerySchema,
    postEditSchema,
    postReplySchema,
    postReplyParamsSchema,
    pollVoteSchema,
    trendingQuerySchema,
    exploreQuerySchema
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
postRouter.patch("/:postId", isAuth, authLimiter, validateParams(postParamsSchema), validateBody(postEditSchema), editPost)
postRouter.delete("/:postId", isAuth, authLimiter, validateParams(postParamsSchema), deletePost)
postRouter.post("/:postId/publish", isAuth, authLimiter, validateParams(postParamsSchema), publishDraft)
postRouter.post("/:postId/view", isAuth, validateParams(postParamsSchema), recordPostView)
postRouter.post("/:postId/comments/:commentId/replies", isAuth, authLimiter, validateParams(postReplyParamsSchema), validateBody(postReplySchema), replyToComment)
postRouter.post("/:postId/comments/:commentId/pin", isAuth, authLimiter, validateParams(postReplyParamsSchema), pinComment)
postRouter.post("/:postId/poll/vote", isAuth, authLimiter, validateParams(postParamsSchema), validateBody(pollVoteSchema), voteInPoll)
postRouter.get("/trending", isAuth, validateQuery(trendingQuerySchema), getTrendingPosts)
postRouter.get("/explore", isAuth, validateQuery(exploreQuerySchema), getExplorePosts)

export default postRouter
