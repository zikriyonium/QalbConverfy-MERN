import { randomBytes } from "node:crypto"
import bcrypt from "bcryptjs"
import User from "../models/user.model.js"
import { getAuthCookieOptions } from "../config/authCookie.js"
import { createSessionToken, findLoginUser } from "../modules/auth/service.js"
import { incrementSessionVersion } from "../modules/auth/repository.js"
import { deliverEmail } from "../modules/auth/queue.js"
import { sendServerError } from "../utils/http.js"
import {
    generateOtp,
    hashOtp,
    hashResetToken,
    OTP_MAX_ATTEMPTS,
    OTP_TTL_MS,
    shouldClearOtp
} from "../utils/otp.js"

const setAuthCookie = (res, token) => {
    res.cookie("token", token, {
        ...getAuthCookieOptions(),
        maxAge: 60 * 60 * 1000
    })
}

const otpMessage = "If an account exists for this email, an OTP has been sent."

export const signUp = async (req, res) => {
    try {
        const { name, email, password, userName } = req.body
        const existingUser = await User.findOne({
            $or: [{ email }, { userName }]
        }).select("_id")
        if (existingUser) {
            return res.status(409).json({ message: "Email or username already exists" })
        }

        const hashedPassword = await bcrypt.hash(password, 12)
        const otp = generateOtp()
        const user = await User.create({
            name,
            userName,
            email,
            password: hashedPassword,
            emailVerified: false,
            emailVerificationOtpHash: hashOtp(otp),
            emailVerificationOtpExpires: new Date(Date.now() + OTP_TTL_MS),
            emailVerificationOtpAttempts: 0
        })
        const token = await createSessionToken(user._id, user.sessionVersion)
        setAuthCookie(res, token)

        const deliveries = await Promise.all([
            ["verification", "email-verification-otp", { email, otp }],
            ["welcome", "welcome", { email, name }]
        ].map(async ([key, type, payload]) => {
            try {
                return [key, await deliverEmail(type, payload)]
            } catch (error) {
                const errorType = error instanceof Error ? error.name : "UnknownError"
                console.error(JSON.stringify({
                    level: "error",
                    event: "signup-email-failed",
                    type,
                    error: errorType
                }))
                return [key, "failed"]
            }
        }))

        return res.status(201).json({
            user: user.toJSON(),
            emailDelivery: Object.fromEntries(deliveries)
        })
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: "Email or username already exists" })
        }
        return sendServerError(res, error, "signup")
    }
}

export const signIn = async (req, res) => {
    try {
        const { password, userName } = req.body
        const user = await findLoginUser(userName)
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid username or password" })
        }

        const token = await createSessionToken(user._id, user.sessionVersion)
        setAuthCookie(res, token)
        return res.status(200).json(user)
    } catch (error) {
        return sendServerError(res, error, "signin")
    }
}

export const switchAccount = async (req, res) => {
    try {
        const { password, userName } = req.body
        const user = await findLoginUser(userName)
        if (
            !user ||
            user.passwordAuthEnabled === false ||
            !(await bcrypt.compare(password, user.password))
        ) {
            return res.status(401).json({ message: "Invalid username or password" })
        }
        if (user.accountStatus && user.accountStatus !== "active") {
            return res.status(403).json({ message: "This account is unavailable" })
        }

        const token = await createSessionToken(user._id, user.sessionVersion)
        setAuthCookie(res, token)
        return res.status(200).json(user)
    } catch (error) {
        return sendServerError(res, error, "switch-account")
    }
}

export const signOut = async (req, res) => {
    try {
        await incrementSessionVersion(req.userId)
        res.clearCookie("token", getAuthCookieOptions())
        return res.status(200).json({ message: "Signed out" })
    } catch (error) {
        return sendServerError(res, error, "signout")
    }
}

export const sendVerificationOtp = async (req, res) => {
    try {
        const user = await User.findById(req.userId)
            .select("+email +emailVerificationOtpHash +emailVerificationOtpExpires +emailVerificationOtpAttempts")
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }
        if (user.emailVerified !== false) {
            return res.status(200).json({ message: "Email is already verified", emailVerified: true })
        }

        const otp = generateOtp()
        user.emailVerificationOtpHash = hashOtp(otp)
        user.emailVerificationOtpExpires = new Date(Date.now() + OTP_TTL_MS)
        user.emailVerificationOtpAttempts = 0
        await user.save()

        const delivery = await deliverEmail("email-verification-otp", {
            email: user.email,
            otp
        })
        return res.status(200).json({
            message: "Verification code sent",
            emailDelivery: delivery
        })
    } catch (error) {
        return sendServerError(res, error, "send-verification-otp")
    }
}

export const verifyEmail = async (req, res) => {
    try {
        const existingUser = await User.findById(req.userId).select("emailVerified")
        if (!existingUser) {
            return res.status(404).json({ message: "User not found" })
        }
        if (existingUser.emailVerified !== false) {
            return res.status(200).json({ message: "Email is already verified", emailVerified: true })
        }

        const now = new Date()
        const user = await User.findOneAndUpdate(
            {
                _id: req.userId,
                emailVerified: false,
                emailVerificationOtpHash: hashOtp(req.body.otp),
                emailVerificationOtpExpires: { $gt: now },
                emailVerificationOtpAttempts: { $lt: OTP_MAX_ATTEMPTS }
            },
            {
                $set: { emailVerified: true, emailVerificationOtpAttempts: 0 },
                $unset: {
                    emailVerificationOtpHash: "",
                    emailVerificationOtpExpires: ""
                }
            },
            { new: true, runValidators: true }
        )

        if (!user) {
            const attemptedUser = await User.findOneAndUpdate(
                {
                    _id: req.userId,
                    emailVerified: false,
                    emailVerificationOtpHash: { $exists: true },
                    emailVerificationOtpExpires: { $gt: now },
                    emailVerificationOtpAttempts: { $lt: OTP_MAX_ATTEMPTS }
                },
                { $inc: { emailVerificationOtpAttempts: 1 } },
                { new: true }
            ).select("+emailVerificationOtpAttempts")

            if (attemptedUser && shouldClearOtp(attemptedUser.emailVerificationOtpAttempts)) {
                await User.updateOne(
                    { _id: attemptedUser._id, emailVerificationOtpAttempts: { $gte: OTP_MAX_ATTEMPTS } },
                    {
                        $unset: {
                            emailVerificationOtpHash: "",
                            emailVerificationOtpExpires: ""
                        }
                    }
                )
            }

            return res.status(400).json({ message: "Invalid or expired verification code" })
        }

        return res.status(200).json({ message: "Email verified", emailVerified: true })
    } catch (error) {
        return sendServerError(res, error, "verify-email")
    }
}

export const sendOtp = async (req, res) => {
    try {
        const { email } = req.body
        if (!process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) {
            return sendServerError(res, new Error("Brevo email settings are missing"), "send-otp")
        }
        const user = await User.findOne({ email })
        if (!user) {
            return res.status(200).json({ message: otpMessage })
        }

        const otp = generateOtp()
        const otpHash = hashOtp(otp)
        user.resetOtpHash = otpHash
        user.otpExpires = new Date(Date.now() + OTP_TTL_MS)
        user.otpAttempts = 0
        user.passwordResetTokenHash = undefined
        user.passwordResetExpires = undefined
        await user.save()

        try {
            await deliverEmail("password-reset-otp", { email, otp })
        } catch (error) {
            await User.updateOne(
                { _id: user._id, resetOtpHash: otpHash },
                { $unset: { resetOtpHash: "", otpExpires: "" }, $set: { otpAttempts: 0 } }
            )
            throw error
        }

        return res.status(200).json({ message: otpMessage })
    } catch (error) {
        return sendServerError(res, error, "send-otp")
    }
}

export const verifyOtp = async (req, res) => {
    try {
        const { email, otp } = req.body
        const now = new Date()
        const user = await User.findOneAndUpdate(
            {
                email,
                resetOtpHash: hashOtp(otp),
                otpExpires: { $gt: now },
                otpAttempts: { $lt: OTP_MAX_ATTEMPTS }
            },
            {
                $unset: { resetOtpHash: "", otpExpires: "" },
                $set: { otpAttempts: 0 }
            },
            { new: true }
        )

        if (!user) {
            const attemptedUser = await User.findOneAndUpdate(
                {
                    email,
                    resetOtpHash: { $exists: true },
                    otpExpires: { $gt: now },
                    otpAttempts: { $lt: OTP_MAX_ATTEMPTS }
                },
                { $inc: { otpAttempts: 1 } },
                { new: true }
            ).select("+otpAttempts")

            if (attemptedUser && shouldClearOtp(attemptedUser.otpAttempts)) {
                await User.updateOne(
                    { _id: attemptedUser._id, otpAttempts: { $gte: OTP_MAX_ATTEMPTS } },
                    { $unset: { resetOtpHash: "", otpExpires: "" } }
                )
            }

            return res.status(400).json({ message: "Invalid or expired OTP" })
        }

        const resetToken = randomBytes(32).toString("base64url")
        user.passwordResetTokenHash = hashResetToken(resetToken)
        user.passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000)
        await user.save()

        return res.status(200).json({
            message: "OTP verified",
            resetToken
        })
    } catch (error) {
        return sendServerError(res, error, "verify-otp")
    }
}

export const resetPassword = async (req, res) => {
    try {
        const passwordHash = await bcrypt.hash(req.body.password, 12)
        const user = await User.findOneAndUpdate(
            {
                passwordResetTokenHash: hashResetToken(req.body.resetToken),
                passwordResetExpires: { $gt: new Date() }
            },
            {
                $set: { password: passwordHash },
                $unset: { passwordResetTokenHash: "", passwordResetExpires: "" },
                $inc: { sessionVersion: 1 }
            },
            { new: true, runValidators: true }
        )

        if (!user) {
            return res.status(400).json({ message: "Invalid or expired reset token" })
        }

        return res.status(200).json({ message: "Password reset successfully" })
    } catch (error) {
        return sendServerError(res, error, "reset-password")
    }
}
