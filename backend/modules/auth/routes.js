import express from "express"
import {
    resetPassword,
    sendOtp,
    sendVerificationOtp,
    signIn,
    signOut,
    signUp,
    switchAccount,
    verifyEmail,
    verifyOtp
} from "./controller.js"
import isAuth from "../../middlewares/isAuth.js"
import { authLimiter, otpSendLimiter, otpVerifyLimiter } from "../../middlewares/rateLimit.js"
import { validateBody, validateQuery } from "../../middlewares/validate.js"
import {
    resetPasswordSchema,
    sendOtpSchema,
    signInSchema,
    signUpSchema,
    verifyEmailSchema,
    verifyOtpSchema
} from "./schema.js"
import { beginGoogleLogin, googleOAuthCallback } from "../google/controller.js"
import { googleCallbackSchema } from "../youtube/schema.js"

const authRouter = express.Router()

authRouter.get("/google/start", authLimiter, beginGoogleLogin)
authRouter.get(
    "/google/callback",
    authLimiter,
    validateQuery(googleCallbackSchema),
    googleOAuthCallback
)
authRouter.post("/signup", authLimiter, validateBody(signUpSchema), signUp)
authRouter.post("/signin", authLimiter, validateBody(signInSchema), signIn)
authRouter.post("/switch", isAuth, authLimiter, validateBody(signInSchema), switchAccount)
authRouter.post("/sendVerificationOtp", isAuth, otpSendLimiter, sendVerificationOtp)
authRouter.post("/verifyEmail", isAuth, otpVerifyLimiter, validateBody(verifyEmailSchema), verifyEmail)
authRouter.post("/sendOtp", otpSendLimiter, validateBody(sendOtpSchema), sendOtp)
authRouter.post("/verifyOtp", otpVerifyLimiter, validateBody(verifyOtpSchema), verifyOtp)
authRouter.post("/resetPassword", authLimiter, validateBody(resetPasswordSchema), resetPassword)
authRouter.post("/signout", isAuth, signOut)

export default authRouter
