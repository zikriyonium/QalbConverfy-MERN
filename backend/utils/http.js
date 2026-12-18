import { MediaUploadError } from "./mediaUploadError.js"

export const sendServerError = (res, error, context) => {
    const errorName = error instanceof Error ? error.name : "UnknownError"
    console.error(JSON.stringify({
        level: "error",
        timestamp: new Date().toISOString(),
        context,
        error: errorName,
        ...(typeof error?.code === "string" && /^[A-Z0-9_-]{1,60}$/.test(error.code)
            ? { code: error.code }
            : {}),
        ...(Number.isInteger(error?.code) ? { databaseCode: error.code } : {}),
        ...(typeof error?.codeName === "string" && /^[A-Za-z0-9_-]{1,60}$/.test(error.codeName)
            ? { databaseCodeName: error.codeName }
            : {}),
        ...(Number.isInteger(error?.providerStatus)
            ? { providerStatus: error.providerStatus }
            : {})
    }))

    if (error instanceof MediaUploadError) {
        return res.status(error.statusCode).json({ message: error.message })
    }

    return res.status(500).json({ message: "An unexpected error occurred" })
}
