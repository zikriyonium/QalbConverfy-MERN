import mongoose from "mongoose"

const youtubeQuotaSchema = new mongoose.Schema({
    day: {
        type: String,
        required: true
    },
    lastKeyName: {
        type: String,
        enum: ["YT_API_KEY_1", "YT_API_KEY_2", "YT_API_KEY_3"],
        default: null
    },
    units: {
        type: Number,
        default: 0,
        min: 0
    },
    alertSent: {
        type: Boolean,
        default: false
    },
    alertSentAt: {
        type: Date,
        default: null
    },
    expiresAt: {
        type: Date,
        required: true
    }
}, { timestamps: true })

youtubeQuotaSchema.index({ day: 1 }, { unique: true })
youtubeQuotaSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const YouTubeQuota = mongoose.model("YouTubeQuota", youtubeQuotaSchema)

export default YouTubeQuota
