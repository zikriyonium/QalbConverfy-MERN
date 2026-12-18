import Redis from "ioredis"

export const redisClient = process.env.REDIS_URL
    ? new Redis(process.env.REDIS_URL, {
        lazyConnect: true,
        maxRetriesPerRequest: null,
        enableReadyCheck: true,
        connectTimeout: 8000,
        retryStrategy: (attempt) => Math.min(attempt * 1000, 15000)
    })
    : null

let lastRedisErrorLog = 0
redisClient?.on("error", (error) => {
    const now = Date.now()
    if (now - lastRedisErrorLog > 30000) {
        lastRedisErrorLog = now
        console.warn(JSON.stringify({
            level: "warn",
            event: "redis-error",
            error: error instanceof Error ? error.name : "UnknownError"
        }))
    }
})

export const connectRedis = async () => {
    if (!redisClient) {
        if (process.env.NODE_ENV === "production") {
            throw new Error("REDIS_URL is required in production")
        }
        return false
    }

    if (redisClient.status === "wait") {
        try {
            await Promise.race([
                redisClient.connect(),
                new Promise((_, reject) => setTimeout(() => reject(new Error("Redis connect timeout")), 10000))
            ])
        } catch {
            console.warn(JSON.stringify({ level: "warn", event: "redis-unavailable-continuing-without" }))
            return false
        }
    }
    return redisClient.status === "ready"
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
