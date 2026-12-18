import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"

const readEncryptionKey = (value) => {
    if (typeof value !== "string" || !value) {
        throw new Error("YouTube token encryption key is not configured")
    }

    const key = /^[\da-f]{64}$/i.test(value)
        ? Buffer.from(value, "hex")
        : Buffer.from(value, "base64")

    if (key.length !== 32) {
        throw new Error("YouTube token encryption key must encode 32 bytes")
    }
    return key
}

export const encryptRefreshToken = (token, encryptionKey = process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY) => {
    if (typeof token !== "string" || !token) {
        throw new Error("A refresh token is required")
    }

    const iv = randomBytes(12)
    const cipher = createCipheriv("aes-256-gcm", readEncryptionKey(encryptionKey), iv)
    const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()])
    return JSON.stringify({
        version: 1,
        iv: iv.toString("base64"),
        tag: cipher.getAuthTag().toString("base64"),
        ciphertext: ciphertext.toString("base64")
    })
}

export const decryptRefreshToken = (encryptedToken, encryptionKey = process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY) => {
    try {
        const envelope = JSON.parse(encryptedToken)
        if (
            envelope?.version !== 1 ||
            typeof envelope.iv !== "string" ||
            typeof envelope.tag !== "string" ||
            typeof envelope.ciphertext !== "string"
        ) {
            throw new Error("Invalid encrypted token")
        }

        const decipher = createDecipheriv(
            "aes-256-gcm",
            readEncryptionKey(encryptionKey),
            Buffer.from(envelope.iv, "base64")
        )
        decipher.setAuthTag(Buffer.from(envelope.tag, "base64"))
        return Buffer.concat([
            decipher.update(Buffer.from(envelope.ciphertext, "base64")),
            decipher.final()
        ]).toString("utf8")
    } catch {
        throw new Error("Stored YouTube refresh token could not be decrypted")
    }
}
