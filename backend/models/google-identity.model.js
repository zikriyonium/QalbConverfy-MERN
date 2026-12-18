import mongoose from "mongoose"

const googleIdentitySchema = new mongoose.Schema({
    subject: {
        type: String,
        required: true,
        unique: true,
        select: false
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    }
}, { timestamps: true })

const GoogleIdentity = mongoose.model("GoogleIdentity", googleIdentitySchema)

export default GoogleIdentity
