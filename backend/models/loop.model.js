import mongoose from "mongoose";

const loopSchema=new mongoose.Schema({
    author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        media: {
            type: String,
            required: true
        },
        caption:{
            type:String
        },
        adaptiveUrl:{ type:String },
        thumbnails:[{ type:String }],
        subtitles:[{
            language:{ type:String, maxLength:10 },
            url:{ type:String }
        }],
        playlist:{ type:mongoose.Schema.Types.ObjectId, ref:"Playlist" },
        watchHistory:[{
            user:{ type:mongoose.Schema.Types.ObjectId, ref:"User" },
            progressSeconds:{ type:Number, min:0, default:0 },
            watchedAt:{ type:Date, default:Date.now }
        }],
        likes:[
            {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            }
        ],
        comments:[
           {
                   author:{
                   type: mongoose.Schema.Types.ObjectId,
                   ref: "User"},
                   message:{
                       type:String
                   }
                   }
        ]
    
},{timestamps:true})

loopSchema.index({ createdAt: -1 })
loopSchema.index({ author: 1, createdAt: -1 })
loopSchema.index({ caption: "text" }, { name: "loop_caption_search_text" })

const Loop=mongoose.model("Loop",loopSchema)

export default Loop