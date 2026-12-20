import { rateLimit } from "express-rate-limit"

const makeLimiter = (limit) => rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many requests. Please try again later." }
})

export const apiLimiter = makeLimiter(1500)
export const authLimiter = makeLimiter(10)
export const messageLimiter = makeLimiter(600)
export const chatActionLimiter = makeLimiter(300)
export const publicProfileLimiter = makeLimiter(100)
export const searchLimiter = makeLimiter(60)
export const otpSendLimiter = makeLimiter(3)
export const otpVerifyLimiter = makeLimiter(5)
export const youtubeLimiter = makeLimiter(30)
