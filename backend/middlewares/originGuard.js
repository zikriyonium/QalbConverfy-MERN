import { getFrontendOrigins } from "../config/frontendOrigins.js"

export const originGuard = (req, res, next) => {
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
        return next()
    }

    const origin = req.headers.origin
    if (!origin) {
        return next()
    }

    if (!getFrontendOrigins().includes(origin)) {
        return res.status(403).json({ message: "Origin is not allowed" })
    }
    return next()
}
