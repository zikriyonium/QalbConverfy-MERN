import { randomBytes } from "node:crypto"
import bcrypt from "bcryptjs"
import sendMail from "../config/Mail.js"
import genToken from "../config/token.js"
import User from "../models/user.model.js"
import { sendServerError } from "../utils/http.js"
import {
    generateOtp,
    hashOtp,
    hashResetToken,
    OTP_MAX_ATTEMPTS,
    OTP_TTL_MS,
    shouldClearOtp
} from "../utils/otp.js"

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/"
}

const setAuthCookie = (res, token) => {
    res.cookie("token", token, {
        ...cookieOptions,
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
        const user = await User.create({ name, userName, email, password: hashedPassword })
        const token = genToken(user._id, user.sessionVersion)
        setAuthCookie(res, token)

        return res.status(201).json(user)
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
        const user = await User.findOne({ userName }).select("+password +sessionVersion")
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid username or password" })
        }

        const token = genToken(user._id, user.sessionVersion)
        setAuthCookie(res, token)
        return res.status(200).json(user)
    } catch (error) {
        return sendServerError(res, error, "signin")
    }
}

export const signOut = async (req, res) => {
    try {
        await User.updateOne({ _id: req.userId }, { $inc: { sessionVersion: 1 } })
        res.clearCookie("token", cookieOptions)
        return res.status(200).json({ message: "Signed out" })
    } catch (error) {
        return sendServerError(res, error, "signout")
    }
}

export const sendOtp = async (req, res) => {
    try {
        const { email } = req.body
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
            await sendMail(email, otp)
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
