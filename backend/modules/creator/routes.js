import express from "express"
import isAuth from "../../middlewares/isAuth.js"
import { authLimiter } from "../../middlewares/rateLimit.js"
import { validateBody, validateParams } from "../../middlewares/validate.js"
import {
    creatorAnalytics,
    createPlaylist,
    createTip,
    getSubscriptionStatus,
    recordWatch,
    requestPayout,
    subscribe,
    unsubscribe
} from "./controller.js"
import { playlistSchema, subscriptionSchema, tipSchema, watchHistorySchema } from "./schema.js"
import { z } from "zod"

const objectId = z.string().regex(/^[a-f\d]{24}$/i)
const creatorRouter = express.Router()

creatorRouter.post("/subscriptions", isAuth, authLimiter, validateBody(subscriptionSchema), subscribe)
creatorRouter.get("/subscriptions/:creatorId", isAuth, authLimiter, validateParams(z.object({ creatorId: objectId })), getSubscriptionStatus)
creatorRouter.delete("/subscriptions/:creatorId", isAuth, validateParams(z.object({ creatorId: objectId })), unsubscribe)
creatorRouter.post("/tips", isAuth, authLimiter, validateBody(tipSchema), createTip)
creatorRouter.post("/playlists", isAuth, authLimiter, validateBody(playlistSchema), createPlaylist)
creatorRouter.post("/loops/:loopId/watch", isAuth, validateParams(z.object({ loopId: objectId })), validateBody(watchHistorySchema), recordWatch)
creatorRouter.get("/analytics", isAuth, creatorAnalytics)
creatorRouter.post("/payouts", isAuth, authLimiter, validateBody(z.object({ amountPaise: z.number().int().min(100).max(10000000) })), requestPayout)

export default creatorRouter
