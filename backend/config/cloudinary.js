import { v2 as cloudinary } from 'cloudinary'
import { rm } from "node:fs/promises"
import { randomUUID } from "node:crypto"

const configureCloudinary = () => {
    if (
        !process.env.CLOUDINARY_CLOUD_NAME ||
        !process.env.CLOUDINARY_API_KEY ||
        !process.env.CLOUDINARY_API_SECRET
    ) {
        throw new Error("Cloudinary configuration is missing")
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
        return result.secure_url
    } finally {
        await rm(file, { force: true })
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