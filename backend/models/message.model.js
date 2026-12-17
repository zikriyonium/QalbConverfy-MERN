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
}
},{timestamps:true})

messageSchema.index({ sender: 1, receiver: 1, createdAt: -1 })

const Message=mongoose.model("Message",messageSchema)
export default Message