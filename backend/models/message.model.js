import mongoose from "mongoose";

const messageSchema=new mongoose.Schema({
sender:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"User"
},
receiver:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"User" 
},
message:{
   type:String 
},
image:{
    type:String  
},
mediaType:{ type:String, enum:["image","video","voice"], default:"image" },
mediaUrl:{ type:String },
replyTo:{ type:mongoose.Schema.Types.ObjectId, ref:"Message" },
reactions:[{
     user:{ type:mongoose.Schema.Types.ObjectId, ref:"User" },
     emoji:{ type:String, maxLength:32 }
}],
seenBy:[{ type:mongoose.Schema.Types.ObjectId, ref:"User" }],
editedAt:{ type:Date },
deletedAt:{ type:Date }
},{timestamps:true})

messageSchema.index({ sender: 1, receiver: 1, createdAt: -1 })

const Message=mongoose.model("Message",messageSchema)
export default Message