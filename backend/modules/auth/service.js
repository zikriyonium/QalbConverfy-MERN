import jwt from "jsonwebtoken"
import { randomUUID } from "node:crypto"
import { findSessionUser, findUserForLogin } from "./repository.js"
import { redisClient } from "../../shared/redis.js"

const SESSION_TTL_SECONDS = 60 * 60

export const findLoginUser = (userName) => findUserForLogin(userName)

export const createSessionToken = async (userId, sessionVersion) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is required")
    }

    const sessionId = randomUUID()
    if (redisClient?.status === "ready") {
        await redisClient.set(`session:${sessionId}`, userId.toString(), "EX", SESSION_TTL_SECONDS)
    } else if (process.env.NODE_ENV === "production" && process.env.REDIS_URL) {
        throw new Error("Redis session store is unavailable")
    }

    return jwt.sign(
        { userId: userId.toString(), sessionVersion, sessionId },
        process.env.JWT_SECRET,
        { expiresIn: SESSION_TTL_SECONDS, algorithm: "HS256" }
    )
}

export const authenticateSession = async (token) => {
    if (!token || !process.env.JWT_SECRET) {
        return null
    }

    let payload
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] })
    } catch {
        return null
    }

    if (
        typeof payload !== "object" ||
        typeof payload.userId !== "string" ||
        !Number.isInteger(payload.sessionVersion) ||
        typeof payload.sessionId !== "string"
    ) {
        return null
    }

    if (redisClient?.status === "ready") {
        const sessionUserId = await redisClient.get(`session:${payload.sessionId}`)
        if (sessionUserId !== payload.userId) {
            return null
        }
    } else if (process.env.NODE_ENV === "production" && process.env.REDIS_URL) {
        throw new Error("Redis session store is unavailable")
    }

    const user = await findSessionUser(payload.userId)
    if (!user || user.sessionVersion !== payload.sessionVersion) {
        return null
    }

    return user._id.toString()
}
