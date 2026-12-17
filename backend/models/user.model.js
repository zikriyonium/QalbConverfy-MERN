import mongoose from "mongoose";

const userSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    userName:{
        type:String,
        required:true,
        unique:true
    },
    email:{
        type:String,
        required:true,
        unique:true,
        select:false
    },
    emailVerified:{
        type:Boolean,
        default:true
    },
     password:{
        type:String,
        required:true,
        select:false
    },
    profileImage:{
        type:String
    },
     bio:{
        type:String
    },
     profession:{
        type:String
    },
    gender:{
        type:String
    },
    followers:[
    {  type:mongoose.Schema.Types.ObjectId,
        ref:"User"
        }
    ],
    following:[
    {  type:mongoose.Schema.Types.ObjectId,
        ref:"User"
        }
    ],
    posts:[
        { type:mongoose.Schema.Types.ObjectId,
          ref:"Post"
        }
    ],
    saved:[
         { type:mongoose.Schema.Types.ObjectId,
          ref:"Post"
        }
    ],
    loops:[
         { type:mongoose.Schema.Types.ObjectId,
          ref:"Loop"
        }
    ],
    story: { type:mongoose.Schema.Types.ObjectId,
          ref:"Story"
        },

    resetOtpHash:{
        type:String,
        select:false
    },
    emailVerificationOtpHash:{
        type:String,
        select:false
    },
    emailVerificationOtpExpires:{
        type:Date,
        select:false
    },
    emailVerificationOtpAttempts:{
        type:Number,
        default:0,
        select:false
    },
    otpExpires:{
        type:Date,
        select:false
    },
    otpAttempts:{
        type:Number,
        default:0,
        select:false
    },
    passwordResetTokenHash:{
        type:String,
        select:false
    },
    passwordResetExpires:{
        type:Date,
        select:false
    },
    sessionVersion:{
        type:Number,
        default:0,
        select:false
    }
},{timestamps:true,
    toJSON:{
        transform(_document, result) {
            delete result.email
            delete result.password
            delete result.emailVerificationOtpHash
            delete result.emailVerificationOtpExpires
            delete result.emailVerificationOtpAttempts
            delete result.resetOtpHash
            delete result.otpExpires
            delete result.otpAttempts
            delete result.passwordResetTokenHash
            delete result.passwordResetExpires
            delete result.sessionVersion
            return result
        }
    },
    toObject:{
        transform(_document, result) {
            delete result.email
            delete result.password
            delete result.emailVerificationOtpHash
            delete result.emailVerificationOtpExpires
            delete result.emailVerificationOtpAttempts
            delete result.resetOtpHash
            delete result.otpExpires
            delete result.otpAttempts
            delete result.passwordResetTokenHash
            delete result.passwordResetExpires
            delete result.sessionVersion
            return result
        }
    }
})

const User=mongoose.model("User",userSchema)
export default User