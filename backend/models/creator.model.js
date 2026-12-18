import mongoose from "mongoose"

const subscriptionSchema = new mongoose.Schema({
    creator: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true, index:true },
    subscriber: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true, index:true },
    status: { type:String, enum:["active","cancelled"], default:"active" }
}, { timestamps:true })
subscriptionSchema.index({ creator:1, subscriber:1 }, { unique:true })

const tipSchema = new mongoose.Schema({
    sender: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true },
    creator: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true, index:true },
    amountPaise: { type:Number, required:true, min:100 },
    currency: { type:String, enum:["INR"], default:"INR" },
    provider: { type:String, enum:["razorpay","upi","manual"], required:true },
    providerPaymentId: { type:String, maxLength:200 },
    status: { type:String, enum:["pending","paid","failed","refunded"], default:"pending", index:true }
}, { timestamps:true })

const payoutSchema = new mongoose.Schema({
    creator: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true, index:true },
    amountPaise: { type:Number, required:true, min:100 },
    status: { type:String, enum:["pending","processing","paid","failed"], default:"pending" },
    providerPayoutId: { type:String, maxLength:200 }
}, { timestamps:true })

const playlistSchema = new mongoose.Schema({
    creator: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true, index:true },
    title: { type:String, required:true, maxLength:200 },
    loops: [{ type:mongoose.Schema.Types.ObjectId, ref:"Loop" }],
    isPublic: { type:Boolean, default:true }
}, { timestamps:true })

export const Subscription = mongoose.model("Subscription", subscriptionSchema)
export const Tip = mongoose.model("Tip", tipSchema)
export const Payout = mongoose.model("Payout", payoutSchema)
export const Playlist = mongoose.model("Playlist", playlistSchema)
