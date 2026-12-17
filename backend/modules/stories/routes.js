import express from "express"
import { getAllStories, getStoryByUserName, uploadStory, viewStory } from "./controller.js"
import isAuth from "../../middlewares/isAuth.js"
import { upload, validateMediaUpload } from "../../middlewares/multer.js"
import { validateBody, validateParams } from "../../middlewares/validate.js"
import { authLimiter } from "../../middlewares/rateLimit.js"
import { postUploadSchema, storyParamsSchema, userNameParamsSchema } from "./schema.js"

const storyRouter = express.Router()

storyRouter.post("/upload", isAuth, authLimiter, upload.single("media"), validateMediaUpload, validateBody(postUploadSchema.pick({ mediaType: true })), uploadStory)
storyRouter.get("/getByUserName/:userName", isAuth, validateParams(userNameParamsSchema), getStoryByUserName)
storyRouter.get("/getAll", isAuth, getAllStories)
storyRouter.post("/view/:storyId", isAuth, validateParams(storyParamsSchema), viewStory)

export default storyRouter
