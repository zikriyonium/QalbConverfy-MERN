import express from "express"
import isAuth from "../../middlewares/isAuth.js"
import optionalAuth from "../../middlewares/optionalAuth.js"
import { searchLimiter } from "../../middlewares/rateLimit.js"
import { validateQuery } from "../../middlewares/validate.js"
import { search, searchRelationshipList } from "./controller.js"
import { relationshipSearchQuerySchema, searchQuerySchema } from "./schema.js"

const searchRouter = express.Router()

searchRouter.get(
    "/",
    searchLimiter,
    optionalAuth,
    validateQuery(searchQuerySchema),
    search
)
searchRouter.get(
    "/relationships",
    searchLimiter,
    isAuth,
    validateQuery(relationshipSearchQuerySchema),
    searchRelationshipList
)

export default searchRouter
