import express from "express"
import isAuth from "../middlewares/isAuth.js"

import { upload, validateMediaUpload } from "../middlewares/multer.js"
import { getAllStories, getStoryByUserName, uploadStory, viewStory } from "../modules/stories/controller.js"
import { validateBody, validateParams } from "../middlewares/validate.js"
import { postUploadSchema, storyParamsSchema, userNameParamsSchema } from "../modules/stories/schema.js"


const storyRouter=express.Router()

storyRouter.post("/upload",isAuth,upload.single("media"),validateMediaUpload,validateBody(postUploadSchema.pick({mediaType:true})),uploadStory)
storyRouter.get("/getByUserName/:userName",isAuth,validateParams(userNameParamsSchema),getStoryByUserName)
storyRouter.get("/getAll",isAuth,getAllStories)
storyRouter.post("/view/:storyId",isAuth,validateParams(storyParamsSchema),viewStory)


export default storyRouter