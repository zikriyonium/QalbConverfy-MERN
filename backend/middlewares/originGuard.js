export const originGuard = (req, res, next) => {
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
        return next()
    }

    const origin = req.headers.origin
    if (!origin) {
        return next()
    }

    const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
        .split(",")
        .map((value) => value.trim())

    if (!allowedOrigins.includes(origin)) {
        return res.status(403).json({ message: "Origin is not allowed" })
    }
    return next()
}
