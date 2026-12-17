 import jwt from "jsonwebtoken"
 import User from "../models/user.model.js"
 import { sendServerError } from "../utils/http.js"

 const isAuth = async (req, res, next) => {
     const token = req.cookies?.token
     if (!token) {
         return res.status(401).json({ message: "Authentication required" })
    }

     let payload
     try {
         payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] })
     } catch {
         return res.status(401).json({ message: "Authentication required" })
     }

     if (
         typeof payload !== "object" ||
         typeof payload.userId !== "string" ||
         !Number.isInteger(payload.sessionVersion)
     ) {
         return res.status(401).json({ message: "Authentication required" })
     }

     try {
         const user = await User.findById(payload.userId).select("+sessionVersion")
         if (!user || user.sessionVersion !== payload.sessionVersion) {
             return res.status(401).json({ message: "Authentication required" })
         }

         req.userId = user._id.toString()
         return next()
     } catch (error) {
         return sendServerError(res, error, "authentication")
     }
 }

 export default isAuth