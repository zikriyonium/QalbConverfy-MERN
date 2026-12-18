import { v2 as cloudinary } from 'cloudinary'
import { rm } from "node:fs/promises"
import { randomUUID } from "node:crypto"
import { MediaUploadError, mapMediaProviderError } from "../utils/mediaUploadError.js"

const configureCloudinary = () => {
    if (
        !process.env.CLOUDINARY_CLOUD_NAME ||
        !process.env.CLOUDINARY_API_KEY ||
        !process.env.CLOUDINARY_API_SECRET
    ) {
        throw new MediaUploadError("MEDIA_STORAGE_NOT_CONFIGURED", 503)
    }

    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
    })
}

const uploadOnCloudinary = async (file) => {
    try {
        configureCloudinary()

        const result = await cloudinary.uploader.upload(file, {
            resource_type: "auto"
        })
        if (!result?.secure_url) {
            throw new MediaUploadError("MEDIA_STORAGE_INVALID_RESPONSE", 502)
        }
        return result.secure_url
    } catch (error) {
        if (error instanceof MediaUploadError) {
            throw error
        }
        throw mapMediaProviderError(error)
    } finally {
        await rm(file, { force: true })
    }
}

export const deleteCloudinaryMedia = async (secureUrl) => {
    if (!secureUrl) return false
    configureCloudinary()
    try {
        const url = new URL(secureUrl)
        const segments = url.pathname.split("/").filter(Boolean)
        const uploadIndex = segments.findIndex((segment) => segment === "upload")
        if (uploadIndex < 0) return false
        const afterUpload = segments.slice(uploadIndex + 1)
        const first = afterUpload.findIndex((segment) => !/^v\d+$/.test(segment) && !segment.includes("_"))
        const publicParts = afterUpload.slice(first < 0 ? 0 : first)
        const publicId = publicParts.join("/").replace(/\.[^.]+$/, "")
        const resourceType = /\/video\//.test(url.pathname) ? "video" : "image"
        await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true })
        return true
    } catch {
        return false
    }
}


export const signUpload = (userId, mediaType) => {
    configureCloudinary()
    const timestamp = Math.floor(Date.now() / 1000)
    const folder = `qalbconverfy/${userId}`
    const publicId = randomUUID()
    const resourceType = mediaType === "video" ? "video" : "image"
    const params = { folder, public_id: publicId, timestamp }

    return {
        apiKey: process.env.CLOUDINARY_API_KEY,
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        folder,
        publicId,
        resourceType,
        signature: cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET),
        timestamp
    }
}

export default uploadOnCloudinary
