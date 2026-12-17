import multer from "multer"
import { randomUUID } from "node:crypto"
import { mkdir, rm } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { fileTypeFromFile } from "file-type"

const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../public")
await mkdir(uploadDirectory, { recursive: true })

const fileExtensions = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov"
}

const imageMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"]
const mediaMimes = [...imageMimes, "video/mp4", "video/webm", "video/quicktime"]
const videoMimes = ["video/mp4", "video/webm", "video/quicktime"]

const storage = multer.diskStorage({
    destination: uploadDirectory,
    filename: (_req, file, callback) => {
        callback(null, `${randomUUID()}${fileExtensions[file.mimetype]}`)
    }
})

const createUploader = (allowedMimes) => multer({
    storage,
    limits: {
        fileSize: 25 * 1024 * 1024,
        files: 1,
        fields: 10,
        fieldSize: 64 * 1024
    },
    fileFilter: (_req, file, callback) => {
        if (!allowedMimes.includes(file.mimetype)) {
            const error = new Error("Unsupported upload type")
            error.status = 415
            return callback(error)
        }

        return callback(null, true)
    }
})

const validateUploadedFile = (allowedMimes) => async (req, res, next) => {
    if (!req.file) {
        return next()
    }

    try {
        const detectedType = await fileTypeFromFile(req.file.path)
        if (!detectedType || detectedType.mime !== req.file.mimetype || !allowedMimes.includes(detectedType.mime)) {
            await rm(req.file.path, { force: true })
            return res.status(415).json({ message: "Unsupported upload type" })
        }

        return next()
    } catch (error) {
        await rm(req.file.path, { force: true })
        return next(error)
    }
}

export const upload = createUploader(mediaMimes)
export const imageUpload = createUploader(imageMimes)
export const videoUpload = createUploader(videoMimes)
export const validateMediaUpload = validateUploadedFile(mediaMimes)
export const validateImageUpload = validateUploadedFile(imageMimes)
export const validateVideoUpload = validateUploadedFile(videoMimes)
