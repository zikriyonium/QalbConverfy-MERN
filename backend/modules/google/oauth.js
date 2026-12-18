import {
    createHash,
    randomBytes,
    timingSafeEqual
} from "node:crypto"
import { redisClient } from "../../shared/redis.js"

export const OAUTH_STATE_TTL_SECONDS = 600
export const GOOGLE_SCOPES = Object.freeze({
    login: ["openid", "email", "profile"],
    youtube: [
        "openid",
        "email",
        "profile",
        "https://www.googleapis.com/auth/youtube.readonly"
    ]
})

export class OAuthError extends Error {
    constructor(code, message = "Google authorization could not be completed") {
        super(message)
        this.name = "OAuthError"
        this.code = code
    }
}

const getGoogleConfig = () => {
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = process.env
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
        throw new OAuthError("configuration", "Google OAuth is not configured")
    }

    let callbackUrl
    try {
        callbackUrl = new URL(GOOGLE_REDIRECT_URI)
    } catch {
        throw new OAuthError("configuration", "Google OAuth callback URL is invalid")
    }
    if (
        !["https:", "http:"].includes(callbackUrl.protocol) ||
        (process.env.NODE_ENV === "production" && callbackUrl.protocol !== "https:")
    ) {
        throw new OAuthError("configuration", "Google OAuth callback URL is invalid")
    }

    return { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET, redirectUri: callbackUrl.toString() }
}

export const createGoogleAuthorization = async ({
    purpose,
    userId,
    sessionVersion,
    redis = redisClient
}) => {
    if (!["login", "youtube"].includes(purpose)) {
        throw new OAuthError("invalid-purpose")
    }
    if (!redis || redis.status !== "ready") {
        throw new OAuthError("state-store-unavailable", "Google sign-in is temporarily unavailable")
    }

    const config = getGoogleConfig()
    const state = randomBytes(32).toString("base64url")
    const codeVerifier = randomBytes(32).toString("base64url")
    const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url")
    const statePayload = {
        purpose,
        userId: userId ? userId.toString() : null,
        sessionVersion: Number.isInteger(sessionVersion) ? sessionVersion : null,
        codeVerifier,
        createdAt: Date.now()
    }

    const stored = await redis.set(
        `google-oauth-state:${state}`,
        JSON.stringify(statePayload),
        "EX",
        OAUTH_STATE_TTL_SECONDS,
        "NX"
    )
    if (stored !== "OK") {
        throw new OAuthError("state-store-unavailable")
    }

    const authorizationParameters = {
        client_id: config.clientId,
        redirect_uri: config.redirectUri,
        response_type: "code",
        scope: GOOGLE_SCOPES[purpose].join(" "),
        state,
        code_challenge: codeChallenge,
        code_challenge_method: "S256"
    }
    if (purpose === "youtube") {
        authorizationParameters.access_type = "offline"
        authorizationParameters.prompt = "consent"
    } else {
        authorizationParameters.prompt = "select_account"
    }
    const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth")
    authorizationUrl.search = new URLSearchParams(authorizationParameters).toString()

    return { state, authorizationUrl: authorizationUrl.toString() }
}

const statesMatch = (providedState, cookieState) => {
    if (typeof providedState !== "string" || typeof cookieState !== "string") {
        return false
    }
    const provided = Buffer.from(providedState)
    const cookie = Buffer.from(cookieState)
    return provided.length === cookie.length && timingSafeEqual(provided, cookie)
}

export const consumeGoogleOAuthState = async ({
    providedState,
    cookieState,
    redis = redisClient
}) => {
    if (!statesMatch(providedState, cookieState)) {
        throw new OAuthError("state-mismatch")
    }
    if (!redis || redis.status !== "ready") {
        throw new OAuthError("state-store-unavailable")
    }

    const stored = await redis.getdel(`google-oauth-state:${providedState}`)
    if (!stored) {
        throw new OAuthError("state-expired")
    }

    let payload
    try {
        payload = JSON.parse(stored)
    } catch {
        throw new OAuthError("state-invalid")
    }
    if (
        !["login", "youtube"].includes(payload?.purpose) ||
        typeof payload.codeVerifier !== "string" ||
        typeof payload.createdAt !== "number" ||
        (payload.purpose === "youtube" && (
            typeof payload.userId !== "string" ||
            !Number.isInteger(payload.sessionVersion)
        ))
    ) {
        throw new OAuthError("state-invalid")
    }
    return payload
}

export const exchangeGoogleCode = async (code, codeVerifier) => {
    const config = getGoogleConfig()
    let response
    try {
        response = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            signal: AbortSignal.timeout(10000),
            body: new URLSearchParams({
                code,
                client_id: config.clientId,
                client_secret: config.clientSecret,
                redirect_uri: config.redirectUri,
                grant_type: "authorization_code",
                code_verifier: codeVerifier
            })
        })
    } catch {
        throw new OAuthError("token-exchange-failed")
    }

    if (!response.ok) {
        throw new OAuthError("token-exchange-failed")
    }
    const tokens = await response.json()
    if (typeof tokens.access_token !== "string" || !tokens.access_token) {
        throw new OAuthError("token-exchange-failed")
    }
    return tokens
}

export const getVerifiedGoogleAccount = async (accessToken) => {
    let response
    try {
        response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
            headers: { authorization: `Bearer ${accessToken}` },
            signal: AbortSignal.timeout(10000)
        })
    } catch {
        throw new OAuthError("userinfo-failed")
    }

    if (!response.ok) {
        throw new OAuthError("userinfo-failed")
    }
    const account = await response.json()
    if (
        typeof account.sub !== "string" ||
        typeof account.email !== "string" ||
        account.email_verified !== true
    ) {
        throw new OAuthError("email-unverified")
    }
    return {
        subject: account.sub,
        email: account.email.toLowerCase(),
        name: typeof account.name === "string" && account.name.trim()
            ? account.name.trim().slice(0, 80)
            : account.email.split("@")[0].slice(0, 80)
    }
}
