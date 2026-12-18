import mongoose from "mongoose"

const youtubeConnectionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },
    channelId: {
        type: String,
        required: true,
        unique: true
    },
    channelTitle: {
        type: String,
        required: true,
        maxlength: 120
    },
    channelThumbnail: {
        type: String,
        default: ""
    },
    uploadsPlaylistId: {
        type: String,
        required: true
    },
    googleSubject: {
        type: String,
        required: true,
        select: false
    },
    encryptedRefreshToken: {
        type: String,
        required: true,
        select: false
    },
    lastSyncedAt: {
        type: Date,
        default: null
    }
}, { timestamps: true })

youtubeConnectionSchema.index({ lastSyncedAt: 1 })

const YouTubeConnection = mongoose.model("YouTubeConnection", youtubeConnectionSchema)

export default YouTubeConnection
