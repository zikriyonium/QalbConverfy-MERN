import mongoose from "mongoose"
const notificationSchema=new mongoose.Schema({
    sender:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true   
    },
     receiver:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true   
    },
    type:{
        type:String,
        enum:["like","comment","follow","message","mention","system"],
        required:true
    },
    message:{
        type:String, 
        required:true
    },
    post:{
           type:mongoose.Schema.Types.ObjectId,
           ref:"Post",  
    },
    loop:{
       type:mongoose.Schema.Types.ObjectId,
        ref:"Loop",  
    },

isRead:{
    type:Boolean,
    default:false
}

},{timestamps:true})

notificationSchema.index({ receiver: 1, createdAt: -1 })

const Notification=mongoose.model("Notification",notificationSchema)

export default Notification