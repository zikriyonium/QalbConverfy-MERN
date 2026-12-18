const messages = {
    MEDIA_STORAGE_NOT_CONFIGURED: "Media storage is not configured. Please contact support.",
    MEDIA_STORAGE_AUTH_FAILED: "Media storage is unavailable. Please try again later.",
    MEDIA_STORAGE_FILE_TOO_LARGE: "This file exceeds the media provider's upload limit. Choose a smaller file.",
    MEDIA_STORAGE_RATE_LIMITED: "Media storage is busy. Please try again shortly.",
    MEDIA_STORAGE_INVALID_RESPONSE: "Media storage could not process this upload. Please try again later.",
    MEDIA_STORAGE_PROVIDER_ERROR: "Media storage could not process this upload. Please try again later."
}

export class MediaUploadError extends Error {
    constructor(code, statusCode = 502, providerStatus = null) {
        super(messages[code] || messages.MEDIA_STORAGE_PROVIDER_ERROR)
        this.name = "MediaUploadError"
        this.code = code
        this.statusCode = statusCode
        this.providerStatus = providerStatus
    }
}

export const mapMediaProviderError = (error) => {
    const providerStatus = Number.isInteger(error?.http_code) ? error.http_code : null

    if (providerStatus === 413) {
        return new MediaUploadError("MEDIA_STORAGE_FILE_TOO_LARGE", 413, providerStatus)
    }
    if (providerStatus === 401 || providerStatus === 403) {
        return new MediaUploadError("MEDIA_STORAGE_AUTH_FAILED", 503, providerStatus)
    }
    if (providerStatus === 420 || providerStatus === 429) {
        return new MediaUploadError("MEDIA_STORAGE_RATE_LIMITED", 503, providerStatus)
    }

    return new MediaUploadError("MEDIA_STORAGE_PROVIDER_ERROR", 502, providerStatus)
}
