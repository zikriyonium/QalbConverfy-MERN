import http from "node:http"
import express from "express"
import jwt from "jsonwebtoken"
import { parseCookie } from "cookie"
import { Server } from "socket.io"
import User from "./models/user.model.js"

const app = express()
const server = http.createServer(app)
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())

export const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
        credentials: true
    }
})

const userSocketMap = new Map()

export const getSocketId = (receiverId) => {
    const sockets = userSocketMap.get(receiverId.toString())
    return sockets?.values().next().value
}

io.use(async (socket, next) => {
    try {
        const cookies = parseCookie(socket.handshake.headers.cookie || "")
        const token = cookies.token
        if (!token) {
            return next(new Error("Unauthorized"))
        }

        const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] })
        if (
            typeof payload !== "object" ||
            typeof payload.userId !== "string" ||
            !Number.isInteger(payload.sessionVersion)
        ) {
            return next(new Error("Unauthorized"))
        }

        const user = await User.findById(payload.userId).select("+sessionVersion")
        if (!user || user.sessionVersion !== payload.sessionVersion) {
            return next(new Error("Unauthorized"))
        }

        socket.data.userId = user._id.toString()
        return next()
    } catch {
        return next(new Error("Unauthorized"))
    }
})

io.on("connection", (socket) => {
    const userId = socket.data.userId
    const sockets = userSocketMap.get(userId) || new Set()
    sockets.add(socket.id)
    userSocketMap.set(userId, sockets)
    io.emit("getOnlineUsers", Array.from(userSocketMap.keys()))

    socket.on("disconnect", () => {
        const connectedSockets = userSocketMap.get(userId)
        connectedSockets?.delete(socket.id)
        if (connectedSockets?.size === 0) {
            userSocketMap.delete(userId)
        }
        io.emit("getOnlineUsers", Array.from(userSocketMap.keys()))
    })
})

export { app, server }
