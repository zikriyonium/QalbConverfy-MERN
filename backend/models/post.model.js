import mongoose from "mongoose";

const postSchema = new mongoose.Schema({
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    mediaType: {
        type: String,
        enum: ["image", "video"],
        required: true
    },
    media: {
        type: String,
        required: true
    },
    mediaItems:[{
        media: { type:String },
        mediaType: { type:String, enum:["image","video"] },
        altText: { type:String, maxLength:1000 }
    }],
    draft:{
        type:Boolean,
        default:false,
        index:true
    },
    location:{
        name:{ type:String, maxLength:200 },
        latitude:{ type:Number },
        longitude:{ type:Number }
    },
    hashtags:[{ type:String, trim:true, lowercase:true }],
    mentions:[{ type:mongoose.Schema.Types.ObjectId, ref:"User" }],
    views:[{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User"
    }],
    pinned:{
        type:Boolean,
        default:false
    },
    zubaan:{
        originalLanguage:{ type:String, enum:["hi","hinglish","ur","en","other"], default:"hinglish" },
        hindi:{ type:String, maxLength:2200 },
        hinglish:{ type:String, maxLength:2200 },
        urdu:{ type:String, maxLength:2200 }
    },
    asliBadge:{
        enabled:{ type:Boolean, default:false },
        aiGenerated:{ type:Boolean, default:false },
        originalCredit:{ type:String, maxLength:500 }
    },
    poll:{
        question:{ type:String, maxLength:500 },
        options:[{
            text:{ type:String, maxLength:200 },
            voters:[{ type:mongoose.Schema.Types.ObjectId, ref:"User" }]
        }],
        endsAt:{ type:Date }
    },
    caption:{
        type:String
    },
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
        },
        pinned:{ type:Boolean, default:false },
        parentComment:{ type:mongoose.Schema.Types.ObjectId },
        replies:[{
            author:{ type:mongoose.Schema.Types.ObjectId, ref:"User" },
            message:{ type:String, maxLength:2000 },
            createdAt:{ type:Date, default:Date.now }
        }]
        }
    ]

}, { timestamps: true })

postSchema.index({ createdAt: -1 })
postSchema.index({ author: 1, createdAt: -1 })
postSchema.index({ hashtags: 1, createdAt: -1 })
postSchema.index({ draft: 1, author: 1, createdAt: -1 })
postSchema.index({ views: -1, likes: -1, createdAt: -1 })
postSchema.index(
    { caption: "text", hashtags: "text", "location.name": "text" },
    { weights: { hashtags: 5, caption: 3, "location.name": 2 }, name: "post_content_search_text" }
)

const Post = mongoose.model("Post",postSchema)
export default Post