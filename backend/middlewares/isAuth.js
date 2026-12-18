 import { authenticateSession } from "../modules/auth/service.js"
 import { sendServerError } from "../utils/http.js"
import User from "../models/user.model.js"

 const isAuth = async (req, res, next) => {
     const token = req.cookies?.token
     if (!token) {
         return res.status(401).json({ message: "Authentication required" })
    }

     try {
         const userId = await authenticateSession(token)
         if (!userId) {
             return res.status(401).json({ message: "Authentication required" })
         }

         req.userId = userId
        const user = await User.findById(userId).select("+role +accountStatus")
        if (!user || ["suspended", "banned", "deactivated", "deleted"].includes(user.accountStatus)) {
            return res.status(403).json({ message: "Account is not active" })
        }
        req.currentUserRole = user.role || "user"
         return next()
     } catch (error) {
         return sendServerError(res, error, "authentication")
     }
 }

 export default isAuth