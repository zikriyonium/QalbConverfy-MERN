import "dotenv/config"
import express from "express"
import connectDb from "./config/db.js"
import cookieParser from "cookie-parser"
import cors from "cors"
import helmet from "helmet"
import multer from "multer"
import authRouter from "./routes/auth.routes.js"
import userRouter from "./routes/user.routes.js"
import postRouter from "./routes/post.routes.js"
import loopRouter from "./routes/loop.routes.js"
import storyRouter from "./routes/story.routes.js"
import messageRouter from "./routes/message.routes.js"
import { app, server } from "./socket.js"
import { apiLimiter } from "./middlewares/rateLimit.js"
import { sanitizeRequest } from "./middlewares/sanitize.js"

const port = process.env.PORT || 5000
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())

app.use(helmet())
app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(express.json({ limit: "32kb" }))
app.use(express.urlencoded({ extended: false, limit: "32kb" }))
app.use(cookieParser())
app.use(sanitizeRequest)
app.use("/api", apiLimiter)

app.use("/api/auth", authRouter)
app.use("/api/user", userRouter)
app.use("/api/post", postRouter)
app.use("/api/loop", loopRouter)
app.use("/api/story", storyRouter)
app.use("/api/message", messageRouter)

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
        await connectDb()
        server.listen(port, () => {
            console.log(`Server started on port ${port}`)
        })
    } catch (error) {
        const errorType = error instanceof Error ? error.name : "UnknownError"
        console.error(`[startup] ${errorType}`)
        process.exitCode = 1
    }
}

startServer()
