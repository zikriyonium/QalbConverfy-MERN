import "dotenv/config"
import express from "express"
import connectDb from "./config/db.js"
import cookieParser from "cookie-parser"
import cors from "cors"
import helmet from "helmet"
import multer from "multer"
import authRouter from "./modules/auth/routes.js"
import userRouter, { publicUserRouter } from "./modules/users/routes.js"
import postRouter from "./modules/posts/routes.js"
import loopRouter from "./modules/loops/routes.js"
import storyRouter from "./modules/stories/routes.js"
import messageRouter from "./modules/chat/routes.js"
import notificationRouter from "./modules/notifications/routes.js"
import safetyRouter from "./modules/safety/routes.js"
import creatorRouter from "./modules/creator/routes.js"
import youtubeRouter from "./modules/youtube/routes.js"
import searchRouter from "./modules/search/routes.js"
import { startYouTubeSyncScheduler } from "./modules/youtube/service.js"
import { originGuard } from "./middlewares/originGuard.js"
import { app, server } from "./socket.js"
import { apiLimiter } from "./middlewares/rateLimit.js"
import { sanitizeRequest } from "./middlewares/sanitize.js"
import { connectRedis, redisClient } from "./shared/redis.js"
import mongoose from "mongoose"
import { initializeSocketAdapter } from "./socket.js"
import { dropUnsupportedPostIndex } from "./modules/posts/migrations.js"
import { dropUniqueEmailIndex } from "./modules/users/migrations.js"

const port = process.env.PORT || 5000
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())

if (process.env.NODE_ENV === "production" || process.env.RENDER) {
    app.set("trust proxy", 1)
}

app.use(helmet())
app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(express.json({ limit: "32kb" }))
app.use(express.urlencoded({ extended: false, limit: "32kb" }))
app.use(cookieParser())
app.use(sanitizeRequest)
app.use(originGuard)
app.use("/api", apiLimiter)

app.use("/api/auth", authRouter)
app.use("/api/public/users", publicUserRouter)
app.use("/api/user", userRouter)
app.use("/api/post", postRouter)
app.use("/api/loop", loopRouter)
app.use("/api/story", storyRouter)
app.use("/api/message", messageRouter)
app.use("/api/notifications", notificationRouter)
app.use("/api/safety", safetyRouter)
app.use("/api/creator", creatorRouter)
app.use("/api/youtube", youtubeRouter)
app.use("/api/search", searchRouter)

app.get("/health/live", (_req, res) => res.status(200).json({ status: "live" }))
app.get("/health/ready", (_req, res) => {
    const databaseReady = mongoose.connection.readyState === 1
    const redisReady = !redisClient || redisClient.status === "ready"
    const ready = databaseReady && redisReady
    return res.status(ready ? 200 : 503).json({
        status: ready ? "ready" : "not-ready",
        database: databaseReady ? "ready" : "unavailable",
        redis: redisReady ? "ready" : "unavailable"
    })
})

app.use((req, res) => res.status(404).json({ message: "Route not found" }))

app.use((error, _req, res, _next) => {
    const errorType = error instanceof Error ? error.name : "UnknownError"
    console.error(`[request] ${errorType}`)

    if (error instanceof multer.MulterError) {
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400
        return res.status(status).json({
            message: status === 413 ? "Uploaded file is too large" : "Invalid upload"
        })
    }

    if (error?.status === 415) {
        return res.status(415).json({ message: "Unsupported upload type" })
    }
    if (error?.status === 413) {
        return res.status(413).json({ message: "Request is too large" })
    }
    if (error?.status === 400) {
        return res.status(400).json({ message: "Invalid request" })
    }

    return res.status(500).json({ message: "An unexpected error occurred" })
})

const startServer = async () => {
    try {
        if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
            throw new Error("JWT_SECRET must contain at least 32 bytes")
        }
        await connectRedis()
        await connectDb()
        const removedUniqueEmailIndex = await dropUniqueEmailIndex()
        if (removedUniqueEmailIndex) {
            console.warn(JSON.stringify({
                level: "warn",
                event: "removed-unique-email-index"
            }))
        }
        const removedUnsupportedIndex = await dropUnsupportedPostIndex()
        if (removedUnsupportedIndex) {
            console.warn(JSON.stringify({
                level: "warn",
                event: "removed-unsupported-post-index"
            }))
        }
        await initializeSocketAdapter()
        server.listen(port, () => {
            console.log(`Server started on port ${port}`)
            startYouTubeSyncScheduler()
        })
    } catch (error) {
        const errorType = error instanceof Error ? error.name : "UnknownError"
        console.error(`[startup] ${errorType}`)
        process.exitCode = 1
    }
}

startServer()
