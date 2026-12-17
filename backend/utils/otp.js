import { createHash, createHmac, randomBytes, randomInt } from "node:crypto"

export const OTP_TTL_MS = 5 * 60 * 1000
export const OTP_MAX_ATTEMPTS = 5

export const generateOtp = () => String(randomInt(100000, 1000000))

export const hashOtp = (otp) => {
    const secret = process.env.JWT_SECRET
    if (!secret) {
        throw new Error("JWT_SECRET is required to hash OTPs")
    }

    return createHmac("sha256", secret).update(otp).digest("hex")
}

export const generateResetToken = () => randomBytes(32).toString("base64url")

export const hashResetToken = (token) =>
    createHash("sha256").update(token).digest("hex")

export const shouldClearOtp = (attempts) => attempts >= OTP_MAX_ATTEMPTS
