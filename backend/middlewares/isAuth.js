 import { authenticateSession } from "../modules/auth/service.js"
 import { sendServerError } from "../utils/http.js"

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
         return next()
     } catch (error) {
         return sendServerError(res, error, "authentication")
     }
 }

 export default isAuth