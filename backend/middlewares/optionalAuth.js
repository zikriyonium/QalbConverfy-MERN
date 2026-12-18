import { authenticateSession } from "../modules/auth/service.js"
import User from "../models/user.model.js"
import { sendServerError } from "../utils/http.js"

const optionalAuth = async (req, res, next) => {
    const token = req.cookies?.token
    if (!token) {
        return next()
    }

    try {
        const userId = await authenticateSession(token)
        if (!userId) {
            return next()
        }

        const user = await User.findById(userId).select("+accountStatus")
        if (user && (!user.accountStatus || user.accountStatus === "active")) {
            req.userId = userId
        }

        return next()
    } catch (error) {
        return sendServerError(res, error, "optional-authentication")
    }
}

export default optionalAuth
