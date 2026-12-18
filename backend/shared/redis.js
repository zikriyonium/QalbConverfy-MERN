import Redis from "ioredis"

export const redisClient = process.env.REDIS_URL
    ? new Redis(process.env.REDIS_URL, {
        lazyConnect: true,
        maxRetriesPerRequest: null,
        enableReadyCheck: true
    })
    : null

export const connectRedis = async () => {
    if (!redisClient) {
        if (process.env.NODE_ENV === "production") {
            throw new Error("REDIS_URL is required in production")
        }
        return false
    }

    if (redisClient.status === "wait") {
        await redisClient.connect()
    }
    return true
}

export const cacheGet = async (key) => {
    if (!redisClient || redisClient.status !== "ready") {
        return null
    }

    const value = await redisClient.get(key)
    return value ? JSON.parse(value) : null
}

export const cacheSet = async (key, value, ttlSeconds) => {
    if (!redisClient || redisClient.status !== "ready") {
        return false
    }

    await redisClient.set(key, JSON.stringify(value), "EX", ttlSeconds)
    return true
}

export const cacheDelete = async (...keys) => {
    if (!redisClient || redisClient.status !== "ready" || keys.length === 0) {
        return false
    }

    try {
        await redisClient.del(...keys)
        return true
    } catch (error) {
        console.warn(JSON.stringify({
            level: "warn",
            event: "cache-invalidation-failed",
            error: error instanceof Error ? error.name : "UnknownError"
        }))
        return false
    }
}
