import bcrypt from "bcryptjs"
import { randomBytes } from "node:crypto"
import { getAuthCookieOptions } from "../../config/authCookie.js"
import GoogleIdentity from "../../models/google-identity.model.js"
import User from "../../models/user.model.js"
import { createSessionToken } from "../auth/service.js"
import {
    connectYouTubeChannel,
    disconnectYouTubeAccount,
    YouTubeServiceError
} from "../youtube/service.js"
import {
    consumeGoogleOAuthState,
    createGoogleAuthorization,
    exchangeGoogleCode,
    getVerifiedGoogleAccount,
    OAuthError
} from "./oauth.js"

const STATE_COOKIE = "google_oauth_state"
const STATE_COOKIE_PATH = "/api/auth/google/callback"

const getStateCookieOptions = () => {
    const production = process.env.NODE_ENV === "production"
    return {
        httpOnly: true,
        secure: production,
        sameSite: production ? "none" : "lax",
        path: STATE_COOKIE_PATH,
        maxAge: 10 * 60 * 1000
    }
}

const frontendUrl = (path) => {
    const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:3000")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    const origin = allowedOrigins[0] || "http://localhost:3000"
    return new URL(path, origin).toString()
}

const clearStateCookie = (res) => {
    const options = getStateCookieOptions()
    delete options.maxAge
    return res.clearCookie(STATE_COOKIE, options)
}

const mapGoogleError = (error) => {
    if (error?.code === "account-exists") return "account-exists"
    if (error?.code === "email-unverified") return "email-unverified"
    if (error?.code === "state-mismatch" || error?.code === "state-expired") return "state-error"
    if (error?.code === "session-expired") return "session-expired"
    if (error?.code === "refresh-token-missing") return "refresh-token-missing"
    if (error?.code === "channel-in-use" || error?.code === "channel-already-connected") return "channel-in-use"
    if (error?.code === "configuration" || error?.code === "state-store-unavailable") return "not-configured"
    return "failed"
}

const safeErrorLog = (event, error) => {
    console.warn(JSON.stringify({
        level: "warn",
        event,
        code: error?.code || error?.name || "UnknownError"
    }))
}

const beginAuthorization = async ({ purpose, userId, sessionVersion, res }) => {
    const { state, authorizationUrl } = await createGoogleAuthorization({
        purpose,
        userId,
        sessionVersion
    })
    res.cookie(STATE_COOKIE, state, getStateCookieOptions())
    return authorizationUrl
}

export const beginGoogleLogin = async (_req, res) => {
    try {
        const authorizationUrl = await beginAuthorization({ purpose: "login", res })
        return res.redirect(302, authorizationUrl)
    } catch (error) {
        safeErrorLog("google-login-start-failed", error)
        return res.status(503).json({ message: "Google sign-in is temporarily unavailable" })
    }
}

export const beginGoogleYouTubeConnect = async (req, res) => {
    try {
        const user = await User.findById(req.userId)
            .select("+password +email +emailVerified +passwordAuthEnabled +accountStatus +sessionVersion")
        if (!user || user.accountStatus && user.accountStatus !== "active") {
            return res.status(403).json({ message: "This account cannot connect Google" })
        }
        if (user.emailVerified === false) {
            return res.status(403).json({ message: "Verify your QalbConverfy email before connecting Google" })
        }
        if (user.passwordAuthEnabled !== false) {
            if (!req.body.password || !(await bcrypt.compare(req.body.password, user.password))) {
                return res.status(401).json({ message: "Confirm your QalbConverfy password to continue" })
            }
        }

        const authorizationUrl = await beginAuthorization({
            purpose: "youtube",
            userId: user._id,
            sessionVersion: Number.isInteger(user.sessionVersion) ? user.sessionVersion : 0,
            res
        })
        return res.status(200).json({ authorizationUrl })
    } catch (error) {
        safeErrorLog("google-youtube-start-failed", error)
        return res.status(503).json({ message: "Google connection is temporarily unavailable" })
    }
}

const getAccountByEmail = (email) => User.findOne({
    email: new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")
}).select("_id")

const createGoogleUser = async (googleAccount) => {
    const existingUser = await getAccountByEmail(googleAccount.email)
    if (existingUser) {
        const error = new OAuthError("account-exists")
        error.code = "account-exists"
        throw error
    }

    const user = await User.create({
        name: googleAccount.name,
        userName: `user${randomBytes(6).toString("hex")}`,
        email: googleAccount.email,
        emailVerified: true,
        password: await bcrypt.hash(randomBytes(32).toString("hex"), 12),
        passwordAuthEnabled: false
    })

    try {
        await GoogleIdentity.create({ subject: googleAccount.subject, userId: user._id })
    } catch (error) {
        await User.findByIdAndDelete(user._id)
        if (error?.code === 11000) {
            const duplicate = new OAuthError("account-exists")
            duplicate.code = "account-exists"
            throw duplicate
        }
        throw error
    }
    return user
}

const signInWithGoogle = async (googleAccount, res) => {
    let identity = await GoogleIdentity.findOne({ subject: googleAccount.subject })
        .select("+subject")
    let user = identity
        ? await User.findById(identity.userId)
            .select("+sessionVersion +accountStatus")
        : null

    if (!user) {
        user = await createGoogleUser(googleAccount)
        user.sessionVersion = user.sessionVersion || 0
    }
    if (user.accountStatus && user.accountStatus !== "active") {
        const error = new OAuthError("account-disabled")
        error.code = "account-disabled"
        throw error
    }

    const token = await createSessionToken(user._id, user.sessionVersion || 0)
    res.cookie("token", token, {
        ...getAuthCookieOptions(),
        maxAge: 60 * 60 * 1000
    })
}

const connectYouTubeForUser = async (flow, googleAccount, tokens) => {
    const user = await User.findById(flow.userId)
        .select("+accountStatus +emailVerified +sessionVersion")
    if (!user || user.accountStatus && user.accountStatus !== "active" || user.emailVerified === false) {
        throw new OAuthError("account-disabled")
    }
    const currentSessionVersion = Number.isInteger(user.sessionVersion) ? user.sessionVersion : 0
    if (currentSessionVersion !== flow.sessionVersion) {
        throw new OAuthError("session-expired")
    }
    const grantedScopes = new Set(String(tokens.scope || "").split(/\s+/))
    if (!grantedScopes.has("https://www.googleapis.com/auth/youtube.readonly")) {
        throw new YouTubeServiceError("scope-missing", "YouTube read access was not granted", 403)
    }

    const existingIdentity = await GoogleIdentity.findOne({ subject: googleAccount.subject })
        .select("+subject")
    if (existingIdentity && existingIdentity.userId.toString() !== flow.userId) {
        const error = new YouTubeServiceError("channel-in-use", "Google account is already linked", 409)
        throw error
    }

    let linkedDuringRequest = false
    if (!existingIdentity) {
        try {
            await GoogleIdentity.create({ subject: googleAccount.subject, userId: flow.userId })
            linkedDuringRequest = true
        } catch (error) {
            if (error?.code !== 11000) throw error
            const racedIdentity = await GoogleIdentity.findOne({ subject: googleAccount.subject })
                .select("+subject")
            if (!racedIdentity || racedIdentity.userId.toString() !== flow.userId) {
                throw new YouTubeServiceError("channel-in-use", "Google account is already linked", 409)
            }
        }
    }

    try {
        await connectYouTubeChannel({ userId: flow.userId, googleAccount, tokens })
    } catch (error) {
        if (linkedDuringRequest) {
            await GoogleIdentity.deleteOne({
                subject: googleAccount.subject,
                userId: flow.userId
            })
        }
        throw error
    }
}

export const googleOAuthCallback = async (req, res) => {
    let flow
    try {
        const query = req.validatedQuery
        flow = await consumeGoogleOAuthState({
            providedState: query.state,
            cookieState: req.cookies?.[STATE_COOKIE]
        })
        clearStateCookie(res)

        if (query.error) {
            const error = new OAuthError("authorization-denied")
            throw error
        }
        if (!query.code) {
            throw new OAuthError("missing-code")
        }

        const tokens = await exchangeGoogleCode(query.code, flow.codeVerifier)
        const googleAccount = await getVerifiedGoogleAccount(tokens.access_token)
        if (flow.purpose === "login") {
            await signInWithGoogle(googleAccount, res)
            return res.redirect(302, frontendUrl("/"))
        }

        await connectYouTubeForUser(flow, googleAccount, tokens)
        return res.redirect(302, frontendUrl("/account/safety?youtube=connected"))
    } catch (error) {
        clearStateCookie(res)
        safeErrorLog("google-oauth-callback-failed", error)
        const result = mapGoogleError(error)
        const path = flow?.purpose === "youtube"
            ? `/account/safety?youtube=${encodeURIComponent(result)}`
            : `/signin?google=${encodeURIComponent(result)}`
        return res.redirect(302, frontendUrl(path))
    }
}

export const revokeYouTubeForAccountDeletion = (userId) =>
    disconnectYouTubeAccount(userId, true)
