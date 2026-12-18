import express from "express"
import isAuth from "../../middlewares/isAuth.js"
import { authLimiter, youtubeLimiter } from "../../middlewares/rateLimit.js"
import { validateBody, validateQuery } from "../../middlewares/validate.js"
import { beginGoogleYouTubeConnect } from "../google/controller.js"
import {
    connectYouTubeSchema,
    emptyYouTubeSchema,
    importYouTubeVideosSchema,
    previewYouTubeSchema
} from "./schema.js"
import {
    disconnectYouTube,
    getImportedVideos,
    getYouTubeStatus,
    importVideos,
    previewVideos,
    refreshYouTubeVideos
} from "./controller.js"

const youtubeRouter = express.Router()

youtubeRouter.get("/status", isAuth, youtubeLimiter, getYouTubeStatus)
youtubeRouter.get("/videos/imported", isAuth, youtubeLimiter, getImportedVideos)
youtubeRouter.get(
    "/videos/preview",
    isAuth,
    youtubeLimiter,
    validateQuery(previewYouTubeSchema),
    previewVideos
)
youtubeRouter.post(
    "/connect",
    isAuth,
    authLimiter,
    validateBody(connectYouTubeSchema),
    beginGoogleYouTubeConnect
)
youtubeRouter.post(
    "/videos/import",
    isAuth,
    youtubeLimiter,
    validateBody(importYouTubeVideosSchema),
    importVideos
)
youtubeRouter.post(
    "/sync",
    isAuth,
    youtubeLimiter,
    validateBody(emptyYouTubeSchema),
    refreshYouTubeVideos
)
youtubeRouter.delete("/disconnect", isAuth, authLimiter, disconnectYouTube)

export default youtubeRouter
