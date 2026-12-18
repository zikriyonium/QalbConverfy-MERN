import mongoose from "mongoose"

const youtubeVideoSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    channelId: {
        type: String,
        required: true
    },
    videoId: {
        type: String,
        required: true
    },
    title: {
        type: String,
        required: true,
        maxlength: 100
    },
    description: {
        type: String,
        default: "",
        maxlength: 5000
    },
    thumbnailUrl: {
        type: String,
        default: ""
    },
    duration: {
        type: String,
        default: ""
    },
    publishedAt: {
        type: Date,
        default: null
    },
    privacyStatus: {
        type: String,
        enum: ["public"],
        required: true,
        default: "public"
    },
    isShort: {
        type: Boolean,
        default: false
    },
    expiresAt: {
        type: Date,
        required: true
    }
}, { timestamps: true })

youtubeVideoSchema.index({ userId: 1, videoId: 1 }, { unique: true })
youtubeVideoSchema.index({ userId: 1, isShort: 1, publishedAt: -1 })
youtubeVideoSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const YouTubeVideo = mongoose.model("YouTubeVideo", youtubeVideoSchema)

export default YouTubeVideo
