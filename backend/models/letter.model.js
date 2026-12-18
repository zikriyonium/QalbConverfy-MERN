import mongoose from "mongoose"

const letterSchema = new mongoose.Schema({
    sender: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true, index:true },
    recipient: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true, index:true },
    message: { type:String, required:true, maxLength:10000 },
    deliverAt: { type:Date, required:true, index:true },
    deliveredAt: { type:Date },
    sealed: { type:Boolean, default:true }
}, { timestamps:true })

letterSchema.index({ deliverAt:1, deliveredAt:1 })

export default mongoose.model("Letter", letterSchema)
