import express from "express"
import {
    resetPassword,
    sendOtp,
    sendVerificationOtp,
    signIn,
    signOut,
    signUp,
    verifyEmail,
    verifyOtp
} from "./controller.js"
import isAuth from "../../middlewares/isAuth.js"
import { authLimiter, otpSendLimiter, otpVerifyLimiter } from "../../middlewares/rateLimit.js"
import { validateBody } from "../../middlewares/validate.js"
import {
    resetPasswordSchema,
    sendOtpSchema,
    signInSchema,
    signUpSchema,
    verifyEmailSchema,
    verifyOtpSchema
} from "./schema.js"

const authRouter = express.Router()

authRouter.post("/signup", authLimiter, validateBody(signUpSchema), signUp)
authRouter.post("/signin", authLimiter, validateBody(signInSchema), signIn)
authRouter.post("/sendVerificationOtp", isAuth, otpSendLimiter, sendVerificationOtp)
authRouter.post("/verifyEmail", isAuth, otpVerifyLimiter, validateBody(verifyEmailSchema), verifyEmail)
authRouter.post("/sendOtp", otpSendLimiter, validateBody(sendOtpSchema), sendOtp)
authRouter.post("/verifyOtp", otpVerifyLimiter, validateBody(verifyOtpSchema), verifyOtp)
authRouter.post("/resetPassword", authLimiter, validateBody(resetPasswordSchema), resetPassword)
authRouter.post("/signout", isAuth, signOut)

export default authRouter
