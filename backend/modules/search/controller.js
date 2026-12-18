import { sendServerError } from "../../utils/http.js"
import { searchContent, searchRelationships } from "./service.js"

export const search = async (req, res) => {
    try {
        if (req.validatedQuery.type !== "accounts" && !req.userId) {
            return res.status(401).json({ message: "Authentication required" })
        }
        const result = await searchContent({
            ...req.validatedQuery,
            viewerId: req.userId
        })
        return res.status(200).json(result)
    } catch (error) {
        return sendServerError(res, error, "search-content")
    }
}

export const searchRelationshipList = async (req, res) => {
    try {
        const result = await searchRelationships({
            ...req.validatedQuery,
            viewerId: req.userId
        })
        return res.status(200).json(result)
    } catch (error) {
        return sendServerError(res, error, "search-relationships")
    }
}
