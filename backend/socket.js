import http from "node:http"
import express from "express"
import { parseCookie } from "cookie"
import { Server } from "socket.io"
import { authenticateSession } from "./modules/auth/service.js"
import { createAdapter } from "@socket.io/redis-adapter"
import { redisClient } from "./shared/redis.js"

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

export const initializeSocketAdapter = async () => {
    if (!redisClient || redisClient.status !== "ready") {
        return false
    }

    const publisher = redisClient.duplicate()
    const subscriber = redisClient.duplicate()
    if (publisher.status === "wait") {
        await publisher.connect()
    }
    if (subscriber.status === "wait") {
        await subscriber.connect()
    }
    io.adapter(createAdapter(publisher, subscriber))
    return true
}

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

        const userId = await authenticateSession(token)
        if (!userId) {
            return next(new Error("Unauthorized"))
        }

        socket.data.userId = userId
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

    socket.on("typing", ({ receiverId }) => {
        if (!receiverId) return
        const receiverSocketId = getSocketId(receiverId)
        if (receiverSocketId) io.to(receiverSocketId).emit("typing", { userId })
    })

    socket.on("stopTyping", ({ receiverId }) => {
        if (!receiverId) return
        const receiverSocketId = getSocketId(receiverId)
        if (receiverSocketId) io.to(receiverSocketId).emit("stopTyping", { userId })
    })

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
