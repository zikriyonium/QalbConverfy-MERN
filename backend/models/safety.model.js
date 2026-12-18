import mongoose from "mongoose"

const reportSchema = new mongoose.Schema({
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    targetType: {
        type: String,
        enum: ["post", "loop", "story", "comment", "user"],
        required: true
    },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    reason: {
        type: String,
        enum: [
            "spam",
            "harassment",
            "hate",
            "nudity",
            "violence",
            "copyright",
            "impersonation",
            "illegal",
            "other"
        ],
        required: true
    },
    details: { type: String, maxLength: 2000 },
    status: {
        type: String,
        enum: ["open", "reviewing", "resolved", "dismissed"],
        default: "open",
        index: true
    },
    resolution: { type: String, maxLength: 2000 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true })

reportSchema.index({ status: 1, createdAt: -1 })

const appealSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    report: { type: mongoose.Schema.Types.ObjectId, ref: "Report" },
    reason: { type: String, required: true, maxLength: 2000 },
    status: {
        type: String,
        enum: ["open", "accepted", "rejected"],
        default: "open",
        index: true
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    resolution: { type: String, maxLength: 2000 }
}, { timestamps: true })

const auditLogSchema = new mongoose.Schema({
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    action: { type: String, required: true, index: true },
    targetType: { type: String, required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed }
}, { timestamps: true })

auditLogSchema.index({ createdAt: -1 })

export const Report = mongoose.model("Report", reportSchema)
export const Appeal = mongoose.model("Appeal", appealSchema)
export const AuditLog = mongoose.model("AuditLog", auditLogSchema)
