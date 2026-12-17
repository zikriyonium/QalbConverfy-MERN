import express from "express"
import { resetPassword, sendOtp, signIn, signOut, signUp, verifyOtp } from "../controllers/auth.controllers.js"
import isAuth from "../middlewares/isAuth.js"
import { authLimiter, otpSendLimiter, otpVerifyLimiter } from "../middlewares/rateLimit.js"
import { validateBody } from "../middlewares/validate.js"
import { resetPasswordSchema, sendOtpSchema, signInSchema, signUpSchema, verifyOtpSchema } from "../validation/schemas.js"

const authRouter=express.Router()

authRouter.post("/signup",authLimiter,validateBody(signUpSchema),signUp)
authRouter.post("/signin",authLimiter,validateBody(signInSchema),signIn)
authRouter.post("/sendOtp",otpSendLimiter,validateBody(sendOtpSchema),sendOtp)
authRouter.post("/verifyOtp",otpVerifyLimiter,validateBody(verifyOtpSchema),verifyOtp)
authRouter.post("/resetPassword",authLimiter,validateBody(resetPasswordSchema),resetPassword)
authRouter.post("/signout",isAuth,signOut)
export default authRouter