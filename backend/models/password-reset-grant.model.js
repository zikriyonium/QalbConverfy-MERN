import mongoose from "mongoose"

const passwordResetGrantSchema = new mongoose.Schema({
    tokenHash: { type: String, required: true, unique: true, select: false },
    userIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", select: false }],
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null }
}, { timestamps: true })

passwordResetGrantSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export default mongoose.model("PasswordResetGrant", passwordResetGrantSchema)
