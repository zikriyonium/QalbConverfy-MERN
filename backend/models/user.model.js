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
    passwordAuthEnabled: {
        type: Boolean,
        default: true,
        select: false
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
    role: {
        type: String,
        enum: ["user", "moderator", "admin"],
        default: "user",
        select: false
    },
    accountStatus: {
        type: String,
        enum: ["active", "suspended", "banned", "deactivated", "deleted"],
        default: "active",
        select: false
    },
    isPrivate: {
        type: Boolean,
        default: false
    },
    blockedUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        select: false
    }],
    mutedUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        select: false
    }],
    restrictedUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        select: false
    }],
    followRequests: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        select: false
    }],
    consent: {
        ageConfirmed: { type: Boolean, default: false },
        termsAcceptedAt: { type: Date },
        privacyAcceptedAt: { type: Date },
        parentalConsentRequired: { type: Boolean, default: false },
        parentalConsentStatus: {
            type: String,
            enum: ["not-required", "pending", "approved", "rejected"],
            default: "not-required"
        }
    },
    notificationPreferences:{
        push:{ type:Boolean, default:true },
        email:{ type:Boolean, default:true },
        quietHours:{
            enabled:{ type:Boolean, default:false },
            start:{ type:String, maxLength:5 },
            end:{ type:String, maxLength:5 }
        }
    },
    closeFriends:[{ type:mongoose.Schema.Types.ObjectId, ref:"User" }],
    sukoonMode:{
        enabled:{ type:Boolean, default:false },
        dailyMinutes:{ type:Number, min:1, max:1440, default:30 }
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
    pendingEmail:{
        type:String,
        select:false
    },
    emailChangeOtpHash:{
        type:String,
        select:false
    },
    emailChangeOtpExpires:{
        type:Date,
        select:false
    },
    emailChangeOtpAttempts:{
        type:Number,
        default:0,
        select:false
    },
    passkeys:[{
        credentialId:{ type:String, required:true },
        publicKey:{ type:Buffer, required:true, select:false },
        counter:{ type:Number, default:0 },
        transports:[String],
        name:{ type:String, maxlength:40 }
    }],
    passkeyChallenge:{ type:String, select:false },
    passkeyChallengeExpires:{ type:Date, select:false },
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
            delete result.passwordAuthEnabled
            delete result.emailVerificationOtpHash
            delete result.emailVerificationOtpExpires
            delete result.emailVerificationOtpAttempts
            delete result.pendingEmail
            delete result.emailChangeOtpHash
            delete result.emailChangeOtpExpires
            delete result.emailChangeOtpAttempts
            delete result.passkeyChallenge
            delete result.passkeyChallengeExpires
            delete result.passkeys
            delete result.resetOtpHash
            delete result.otpExpires
            delete result.otpAttempts
            delete result.passwordResetTokenHash
            delete result.passwordResetExpires
            delete result.sessionVersion
            delete result.role
            delete result.accountStatus
            delete result.blockedUsers
            delete result.mutedUsers
            delete result.restrictedUsers
            delete result.followRequests
            delete result.consent
            return result
        }
    },
    toObject:{
        transform(_document, result) {
            delete result.email
            delete result.password
            delete result.passwordAuthEnabled
            delete result.emailVerificationOtpHash
            delete result.emailVerificationOtpExpires
            delete result.emailVerificationOtpAttempts
            delete result.pendingEmail
            delete result.emailChangeOtpHash
            delete result.emailChangeOtpExpires
            delete result.emailChangeOtpAttempts
            delete result.passkeyChallenge
            delete result.passkeyChallengeExpires
            delete result.passkeys
            delete result.resetOtpHash
            delete result.otpExpires
            delete result.otpAttempts
            delete result.passwordResetTokenHash
            delete result.passwordResetExpires
            delete result.sessionVersion
            delete result.role
            delete result.accountStatus
            delete result.blockedUsers
            delete result.mutedUsers
            delete result.restrictedUsers
            delete result.followRequests
            delete result.consent
            return result
        }
    }
})

const User=mongoose.model("User",userSchema)
export default User