import {
    generateAuthenticationOptions,
    generateRegistrationOptions,
    verifyAuthenticationResponse,
    verifyRegistrationResponse
} from "@simplewebauthn/server"
import { z } from "zod"
import User from "../../models/user.model.js"
import { serializeAuthenticatedUser } from "../users/serialization.js"
import { createSessionToken } from "./service.js"
import { getAuthCookieOptions } from "../../config/authCookie.js"
import { sendServerError } from "../../utils/http.js"

const challengeTtlMs = 5 * 60 * 1000
const maxPasskeys = 10
const credentialIdSchema = z.string().regex(/^[a-f\d]{24}$/i)
export const passkeyIdParamsSchema = z.object({ passkeyId: credentialIdSchema })
export const passkeyRegistrationSchema = z.object({
    response: z.record(z.string(), z.unknown()),
    name: z.string().trim().min(1).max(40).optional()
})
export const passkeyAuthenticationSchema = z.object({
    userName: z.string().trim().min(1).max(30),
    response: z.record(z.string(), z.unknown())
})

const webAuthnConfig = () => {
    const rpID = process.env.WEBAUTHN_RP_ID
    const origin = process.env.WEBAUTHN_ORIGIN
    if (!rpID || !origin) return null
    return { rpID, origin }
}

const unavailable = (res) => res.status(503).json({ message: "Passkey sign-in is not configured on this server" })

const setAuthCookie = (res, token) => {
    res.cookie("token", token, {
        ...getAuthCookieOptions(),
        maxAge: 60 * 60 * 1000
    })
}

export const listPasskeys = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("passkeys")
        if (!user) return res.status(404).json({ message: "User not found" })
        return res.status(200).json(user.passkeys.map((passkey) => ({
            id: passkey._id.toString(),
            name: passkey.name || "Passkey",
            createdAt: passkey._id.getTimestamp()
        })))
    } catch (error) {
        return sendServerError(res, error, "list-passkeys")
    }
}

export const createPasskeyRegistrationOptions = async (req, res) => {
    const config = webAuthnConfig()
    if (!config) return unavailable(res)
    try {
        const user = await User.findById(req.userId).select("+passkeys.publicKey +passkeyChallenge +passkeyChallengeExpires")
        if (!user) return res.status(404).json({ message: "User not found" })
        if (user.passkeys.length >= maxPasskeys) {
            return res.status(409).json({ message: "Remove a passkey before adding another" })
        }
        const options = await generateRegistrationOptions({
            rpName: "QalbConverfy",
            rpID: config.rpID,
            userID: new TextEncoder().encode(user._id.toString()),
            userName: user.userName,
            userDisplayName: user.name,
            timeout: challengeTtlMs,
            attestationType: "none",
            authenticatorSelection: {
                residentKey: "preferred",
                userVerification: "required"
            },
            excludeCredentials: user.passkeys.map((passkey) => ({
                id: passkey.credentialId,
                transports: passkey.transports
            }))
        })
        user.passkeyChallenge = options.challenge
        user.passkeyChallengeExpires = new Date(Date.now() + challengeTtlMs)
        await user.save()
        return res.status(200).json(options)
    } catch (error) {
        return sendServerError(res, error, "passkey-registration-options")
    }
}

export const verifyPasskeyRegistration = async (req, res) => {
    const config = webAuthnConfig()
    if (!config) return unavailable(res)
    try {
        const user = await User.findById(req.userId)
            .select("+passkeys.publicKey +passkeyChallenge +passkeyChallengeExpires")
        if (!user || !user.passkeyChallenge || user.passkeyChallengeExpires <= new Date()) {
            return res.status(400).json({ message: "Passkey setup expired. Start again." })
        }
        const verification = await verifyRegistrationResponse({
            response: req.body.response,
            expectedChallenge: user.passkeyChallenge,
            expectedOrigin: config.origin,
            expectedRPID: config.rpID,
            requireUserVerification: true
        })
        if (!verification.verified || !verification.registrationInfo) {
            return res.status(400).json({ message: "Passkey could not be verified" })
        }

        const credential = verification.registrationInfo.credential
        if (user.passkeys.some((entry) => entry.credentialId === credential.id)) {
            return res.status(409).json({ message: "This passkey is already registered" })
        }
        if (user.passkeys.length >= maxPasskeys) {
            return res.status(409).json({ message: "Remove a passkey before adding another" })
        }
        user.passkeys.push({
            credentialId: credential.id,
            publicKey: Buffer.from(credential.publicKey),
            counter: credential.counter,
            transports: credential.transports || [],
            name: req.body.name || "Passkey"
        })
        user.passkeyChallenge = undefined
        user.passkeyChallengeExpires = undefined
        await user.save()
        return res.status(201).json({ message: "Passkey added" })
    } catch (error) {
        return sendServerError(res, error, "verify-passkey-registration")
    }
}

export const removePasskey = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("+passkeys.publicKey")
        if (!user) return res.status(404).json({ message: "User not found" })
        const passkey = user.passkeys.id(req.params.passkeyId)
        if (!passkey) return res.status(404).json({ message: "Passkey not found" })
        user.passkeys.pull({ _id: passkey._id })
        await user.save()
        return res.status(200).json({ message: "Passkey removed" })
    } catch (error) {
        return sendServerError(res, error, "remove-passkey")
    }
}

export const createPasskeyAuthenticationOptions = async (req, res) => {
    const config = webAuthnConfig()
    if (!config) return unavailable(res)
    try {
        const user = await User.findOne({ userName: req.body.userName }).select("+passkeys.publicKey")
        if (!user || user.passkeys.length === 0) {
            return res.status(400).json({ message: "Passkey sign-in is not available for this account" })
        }
        const options = await generateAuthenticationOptions({
            rpID: config.rpID,
            timeout: challengeTtlMs,
            userVerification: "required",
            allowCredentials: user.passkeys.map((passkey) => ({
                id: passkey.credentialId,
                transports: passkey.transports
            }))
        })
        user.passkeyChallenge = options.challenge
        user.passkeyChallengeExpires = new Date(Date.now() + challengeTtlMs)
        await user.save()
        return res.status(200).json(options)
    } catch (error) {
        return sendServerError(res, error, "passkey-authentication-options")
    }
}

export const verifyPasskeyAuthentication = async (req, res) => {
    const config = webAuthnConfig()
    if (!config) return unavailable(res)
    try {
        const user = await User.findOne({ userName: req.body.userName })
            .select("+passkeys.publicKey +passkeyChallenge +passkeyChallengeExpires +sessionVersion +accountStatus")
        if (
            !user ||
            !user.passkeyChallenge ||
            user.passkeyChallengeExpires <= new Date() ||
            (user.accountStatus && user.accountStatus !== "active")
        ) {
            return res.status(401).json({ message: "Passkey sign-in failed. Try another sign-in method." })
        }
        const credential = user.passkeys.find((item) => item.credentialId === req.body.response.id)
        if (!credential) {
            return res.status(401).json({ message: "Passkey sign-in failed. Try another sign-in method." })
        }
        const verification = await verifyAuthenticationResponse({
            response: req.body.response,
            expectedChallenge: user.passkeyChallenge,
            expectedOrigin: config.origin,
            expectedRPID: config.rpID,
            requireUserVerification: true,
            credential: {
                id: credential.credentialId,
                publicKey: new Uint8Array(credential.publicKey),
                counter: credential.counter,
                transports: credential.transports
            }
        })
        if (!verification.verified) {
            return res.status(401).json({ message: "Passkey sign-in failed. Try another sign-in method." })
        }
        credential.counter = verification.authenticationInfo.newCounter
        user.passkeyChallenge = undefined
        user.passkeyChallengeExpires = undefined
        await user.save()
        const token = await createSessionToken(user._id, user.sessionVersion)
        setAuthCookie(res, token)
        return res.status(200).json(serializeAuthenticatedUser(user))
    } catch (error) {
        return sendServerError(res, error, "verify-passkey-authentication")
    }
}
