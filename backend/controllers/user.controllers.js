import uploadOnCloudinary, { deleteCloudinaryMedia } from "../config/cloudinary.js"
import User from "../models/user.model.js"
import Post from "../models/post.model.js"
import Loop from "../models/loop.model.js"
import Story from "../models/story.model.js"
import Message from "../models/message.model.js"
import Conversation from "../models/conversation.model.js"
import Notification from "../models/notification.model.js"
import { getAuthCookieOptions } from "../config/authCookie.js"
import Letter from "../models/letter.model.js"
import { serializePublicProfile } from "../modules/users/public-profile.js"
import {
    getNotificationsForUser,
    markUserNotificationsAsRead,
    notifyUser
} from "../modules/notifications/service.js"
import { sendServerError } from "../utils/http.js"
import { revokeYouTubeForAccountDeletion } from "../modules/google/controller.js"
import YouTubeConnection from "../models/youtube-connection.model.js"
import YouTubeVideo from "../models/youtube-video.model.js"
import { deliverEmail } from "../modules/auth/queue.js"
import { serializeAuthenticatedUser } from "../modules/users/serialization.js"
import { generateOtp, hashOtp, OTP_MAX_ATTEMPTS, OTP_TTL_MS } from "../utils/otp.js"

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

export const getAccountEmail = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("+email +pendingEmail")
        if (!user) return res.status(404).json({ message: "User not found" })
        return res.status(200).json({
            email: user.email,
            emailVerified: user.emailVerified !== false,
            pendingEmail: user.pendingEmail || null
        })
    } catch (error) {
        return sendServerError(res, error, "get-account-email")
    }
}

export const requestEmailChange = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("+email +pendingEmail")
        if (!user) return res.status(404).json({ message: "User not found" })
        if (user.email.toLowerCase() === req.body.email) {
            return res.status(400).json({ message: "That is already the email on this account" })
        }

        const otp = generateOtp()
        user.pendingEmail = req.body.email
        user.emailChangeOtpHash = hashOtp(otp)
        user.emailChangeOtpExpires = new Date(Date.now() + OTP_TTL_MS)
        user.emailChangeOtpAttempts = 0
        await user.save()
        await deliverEmail("email-verification-otp", { email: req.body.email, otp })

        return res.status(200).json({ message: "A verification code was sent to the new email address" })
    } catch (error) {
        return sendServerError(res, error, "request-email-change")
    }
}

export const verifyEmailChange = async (req, res) => {
    try {
        const user = await User.findById(req.userId)
            .select("+pendingEmail +emailChangeOtpHash +emailChangeOtpExpires +emailChangeOtpAttempts")
        if (!user || !user.pendingEmail) {
            return res.status(400).json({ message: "Request an email change first" })
        }
        const now = new Date()
        const changed = await User.updateOne(
            {
                _id: req.userId,
                emailChangeOtpHash: hashOtp(req.body.otp),
                emailChangeOtpExpires: { $gt: now },
                emailChangeOtpAttempts: { $lt: OTP_MAX_ATTEMPTS }
            },
            {
                $set: { email: user.pendingEmail, emailVerified: true, emailChangeOtpAttempts: 0 },
                $unset: {
                    pendingEmail: "",
                    emailChangeOtpHash: "",
                    emailChangeOtpExpires: ""
                }
            }
        )
        if (!changed.modifiedCount) {
            const attempted = await User.updateOne(
                {
                    _id: req.userId,
                    emailChangeOtpHash: { $exists: true },
                    emailChangeOtpExpires: { $gt: now },
                    emailChangeOtpAttempts: { $lt: OTP_MAX_ATTEMPTS }
                },
                { $inc: { emailChangeOtpAttempts: 1 } }
            )
            if (attempted.modifiedCount) {
                await User.updateOne(
                    { _id: req.userId, emailChangeOtpAttempts: { $gte: OTP_MAX_ATTEMPTS } },
                    { $unset: { pendingEmail: "", emailChangeOtpHash: "", emailChangeOtpExpires: "" } }
                )
            }
            return res.status(400).json({ message: "Invalid or expired verification code" })
        }
        const updated = await User.findById(req.userId).select("+email")
        return res.status(200).json({
            message: "Email address updated",
            email: updated.email,
            emailVerified: updated.emailVerified
        })
    } catch (error) {
        return sendServerError(res, error, "verify-email-change")
    }
}

export const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.userId)
            .populate("posts loops posts.author posts.comments.author story following")
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        return res.status(200).json(serializeAuthenticatedUser(user))
    } catch (error) {
        return sendServerError(res, error, "get-current-user")
    }
}

export const suggestedUsers = async (req, res) => {
    try {
        const users = await User.find({ _id: { $ne: req.userId } })
        return res.status(200).json(users)
    } catch (error) {
        return sendServerError(res, error, "suggested-users")
    }
}

export const editProfile = async (req, res) => {
    try {
        const { name, userName, bio, profession, gender } = req.body
        const user = await User.findById(req.userId)
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        const existingUser = await User.findOne({ userName, _id: { $ne: req.userId } }).select("_id")
        if (existingUser) {
            return res.status(409).json({ message: "Username already exists" })
        }

        if (req.file) {
            user.profileImage = await uploadOnCloudinary(req.file.path)
        }
        user.name = name
        user.userName = userName
        user.bio = bio
        user.profession = profession
        user.gender = gender
        await user.save()

        return res.status(200).json(user)
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: "Username already exists" })
        }
        return sendServerError(res, error, "edit-profile")
    }
}

export const getProfile = async (req, res) => {
    try {
        const user = await User.findOne({
            userName: new RegExp(`^${escapeRegex(req.params.userName)}$`, "i")
        })
            .select("name userName profileImage bio profession isPrivate followers following +accountStatus +blockedUsers +followRequests")
            .lean()
        if (!user || (user.accountStatus && user.accountStatus !== "active")) {
            return res.status(404).json({ message: "User not found" })
        }

        const viewerId = req.userId.toString()
        const profileId = user._id.toString()
        const isSelf = viewerId === profileId
        if (!isSelf) {
            const blocked = await User.exists({
                $or: [
                    { _id: req.userId, blockedUsers: user._id },
                    { _id: user._id, blockedUsers: req.userId }
                ]
            })
            if (blocked) {
                return res.status(404).json({ message: "User not found" })
            }
        }

        const followerIds = Array.isArray(user.followers) ? user.followers : []
        const followingIds = Array.isArray(user.following) ? user.following : []
        const followRequestIds = Array.isArray(user.followRequests) ? user.followRequests : []
        const isFollowing = followerIds.some((id) => id.toString() === viewerId)
        const isRequested = followRequestIds.some((id) => id.toString() === viewerId)
        const [postCount, loopCount] = await Promise.all([
            Post.countDocuments({ author: user._id, draft: false }),
            Loop.countDocuments({ author: user._id })
        ])

        const profile = {
            _id: profileId,
            name: user.name,
            userName: user.userName,
            profileImage: user.profileImage || null,
            bio: user.bio || "",
            profession: user.profession || "",
            isPrivate: Boolean(user.isPrivate),
            counts: {
                posts: postCount,
                loops: loopCount,
                followers: followerIds.length,
                following: followingIds.length
            },
            relationship: { isSelf, following: isFollowing, requested: isRequested },
            posts: [],
            loops: [],
            saved: []
        }

        if (profile.isPrivate && !isSelf && !isFollowing) {
            return res.status(200).json(profile)
        }

        const [posts, loops] = await Promise.all([
            Post.find({ author: user._id, draft: false })
                .sort({ createdAt: -1 })
                .limit(60)
                .populate("author", "name userName profileImage")
                .populate("comments.author", "name userName profileImage")
                .lean(),
            Loop.find({ author: user._id })
                .sort({ createdAt: -1 })
                .limit(60)
                .populate("author", "name userName profileImage")
                .populate("comments.author", "name userName profileImage")
                .lean()
        ])
        profile.posts = posts
        profile.loops = loops

        if (isSelf) {
            const owner = await User.findById(req.userId).select("saved").lean()
            if (owner?.saved?.length) {
                profile.saved = await Post.find({ _id: { $in: owner.saved }, draft: false })
                    .sort({ createdAt: -1 })
                    .limit(60)
                    .populate("author", "name userName profileImage")
                    .populate("comments.author", "name userName profileImage")
                    .lean()
            }
        }

        return res.status(200).json(profile)
    } catch (error) {
        return sendServerError(res, error, "get-profile")
    }
}

export const getPublicProfile = async (req, res) => {
    try {
        const user = await User.findOne({
            userName: new RegExp(`^${escapeRegex(req.params.userName)}$`, "i")
        })
            .select("name userName profileImage bio isPrivate followers following +accountStatus +blockedUsers +followRequests")
            .lean()

        if (!user || (user.accountStatus && user.accountStatus !== "active")) {
            return res.status(404).json({ message: "User not found" })
        }

        if (req.userId) {
            const blocked = await User.exists({
                $or: [
                    { _id: req.userId, blockedUsers: user._id },
                    { _id: user._id, blockedUsers: req.userId }
                ]
            })
            if (blocked) {
                return res.status(404).json({ message: "User not found" })
            }
        }

        const [postCount, loopCount] = await Promise.all([
            Post.countDocuments({ author: user._id, draft: false }),
            Loop.countDocuments({ author: user._id })
        ])

        let posts = []
        let loops = []
        let youtubeChannelTitle = null
        let youtubeVideos = []
        if (!user.isPrivate) {
            const [publicPosts, publicLoops, connection, videos] = await Promise.all([
                Post.find({ author: user._id, draft: false })
                    .select("media mediaType caption createdAt mediaItems")
                    .sort({ createdAt: -1, _id: -1 })
                    .limit(60)
                    .lean(),
                Loop.find({ author: user._id })
                    .select("media caption createdAt thumbnails")
                    .sort({ createdAt: -1, _id: -1 })
                    .limit(60)
                    .lean(),
                YouTubeConnection.findOne({ userId: user._id })
                    .select("channelTitle")
                    .lean(),
                YouTubeVideo.find({
                    userId: user._id,
                    privacyStatus: "public",
                    expiresAt: { $gt: new Date() }
                })
                    .select("videoId title description thumbnailUrl duration publishedAt isShort")
                    .sort({ publishedAt: -1, _id: -1 })
                    .limit(60)
                    .lean()
            ])
            posts = publicPosts
            loops = publicLoops
            youtubeChannelTitle = connection?.channelTitle || null
            youtubeVideos = videos
        }

        return res.status(200).json(serializePublicProfile({
            user,
            postCount,
            loopCount,
            posts,
            loops,
            youtubeChannelTitle,
            youtubeVideos,
            viewerId: req.userId
        }))
    } catch (error) {
        return sendServerError(res, error, "get-public-profile")
    }
}

export const follow = async (req, res) => {
    try {
        const targetUserId = req.params.targetUserId
        if (req.userId === targetUserId) {
            return res.status(400).json({ message: "You cannot follow yourself" })
        }

        const [currentUser, targetUser] = await Promise.all([
            User.findById(req.userId).select("+blockedUsers"),
            User.findById(targetUserId).select("+blockedUsers +followRequests")
        ])
        if (!currentUser || !targetUser) {
            return res.status(404).json({ message: "User not found" })
        }
        if (
            targetUser.blockedUsers?.some((id) => id.toString() === req.userId.toString()) ||
            currentUser.blockedUsers?.some((id) => id.toString() === targetUserId)
        ) {
            return res.status(403).json({ message: "You cannot follow this account" })
        }

        const isFollowing = currentUser.following.some((id) => id.toString() === targetUserId)
        const shouldFollow = req.method === "POST"

        if (shouldFollow && !isFollowing) {
            if (targetUser.isPrivate) {
                targetUser.followRequests = targetUser.followRequests || []
                if (!targetUser.followRequests.some((id) => id.toString() === req.userId.toString())) {
                    targetUser.followRequests.push(req.userId)
                    await targetUser.save()
                }
                return res.status(202).json({
                    following: false,
                    requested: true,
                    message: "Follow request sent"
                })
            }
            currentUser.following.push(targetUserId)
            targetUser.followers.push(req.userId)
            await notifyUser({
                sender: currentUser._id,
                receiver: targetUser._id,
                type: "follow",
                message: "started following you"
            })
        } else if (!shouldFollow) {
            if (isFollowing) {
                currentUser.following = currentUser.following.filter((id) => id.toString() !== targetUserId)
                targetUser.followers = targetUser.followers.filter(
                    (id) => id.toString() !== req.userId.toString()
                )
            }
            targetUser.followRequests = (targetUser.followRequests || []).filter(
                (id) => id.toString() !== req.userId.toString()
            )
        }

        await Promise.all([currentUser.save(), targetUser.save()])
        return res.status(200).json({
            following: shouldFollow,
            message: shouldFollow ? "Followed successfully" : "Unfollowed successfully"
        })
    } catch (error) {
        return sendServerError(res, error, "follow-user")
    }
}

export const followByUsername = async (req, res) => {
    try {
        const user = await User.findOne({
            userName: new RegExp(`^${escapeRegex(req.params.userName)}$`, "i")
        }).select("_id")
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        req.params.targetUserId = user._id.toString()
        return follow(req, res)
    } catch (error) {
        return sendServerError(res, error, "follow-user-by-username")
    }
}

export const followingList = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("following")
        return res.status(200).json(user?.following || [])
    } catch (error) {
        return sendServerError(res, error, "following-list")
    }
}

export const search = async (req, res) => {
    try {
        const searchPattern = new RegExp(escapeRegex(req.validatedQuery.keyWord), "i")
        const users = await User.find({
            _id: { $ne: req.userId },
            blockedUsers: { $ne: req.userId },
            accountStatus: "active",
            $or: [
                { userName: searchPattern },
                { name: searchPattern }
            ]
        })
        return res.status(200).json(users)
    } catch (error) {
        return sendServerError(res, error, "search-users")
    }
}

export const setPrivateAccount = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.userId,
            { $set: { isPrivate: Boolean(req.body.isPrivate) } },
            { returnDocument: "after" }
        )
        if (!user) return res.status(404).json({ message: "User not found" })
        return res.status(200).json({ isPrivate: user.isPrivate })
    } catch (error) {
        return sendServerError(res, error, "set-private-account")
    }
}

export const respondToFollowRequest = async (req, res) => {
    try {
        const requesterId = req.params.requesterId
        const [owner, requester] = await Promise.all([
            User.findById(req.userId).select("+followRequests"),
            User.findById(requesterId).select("following")
        ])
        if (!owner || !requester) return res.status(404).json({ message: "User not found" })
        if (!owner.followRequests?.some((id) => id.toString() === requesterId)) {
            return res.status(404).json({ message: "Follow request not found" })
        }

        owner.followRequests = owner.followRequests.filter((id) => id.toString() !== requesterId)
        if (req.body.accept) {
            owner.followers = owner.followers || []
            requester.following = requester.following || []
            if (!owner.followers.some((id) => id.toString() === requesterId)) owner.followers.push(requesterId)
            if (!requester.following.some((id) => id.toString() === req.userId.toString())) requester.following.push(req.userId)
            await Promise.all([owner.save(), requester.save()])
        } else {
            await owner.save()
        }
        return res.status(200).json({ accepted: Boolean(req.body.accept) })
    } catch (error) {
        return sendServerError(res, error, "respond-follow-request")
    }
}

export const updateNotificationPreferences = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.userId,
            { $set: { notificationPreferences: req.body } },
            { returnDocument: "after", runValidators: true }
        )
        if (!user) return res.status(404).json({ message: "User not found" })
        return res.status(200).json({ notificationPreferences: user.notificationPreferences })
    } catch (error) {
        return sendServerError(res, error, "update-notification-preferences")
    }
}

export const closeFriend = async (req, res) => {
    try {
        const user = await User.findById(req.userId)
        if (!user) return res.status(404).json({ message: "User not found" })
        const targetId = req.params.targetUserId
        const exists = user.closeFriends.some((id) => id.toString() === targetId)
        if (req.method === "POST" && !exists) user.closeFriends.push(targetId)
        if (req.method === "DELETE") user.closeFriends = user.closeFriends.filter((id) => id.toString() !== targetId)
        await user.save()
        return res.status(200).json({ closeFriends: user.closeFriends.length })
    } catch (error) {
        return sendServerError(res, error, "update-close-friend")
    }
}

export const updateSukoonMode = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.userId,
            { $set: { sukoonMode: req.body } },
            { returnDocument: "after", runValidators: true }
        )
        if (!user) return res.status(404).json({ message: "User not found" })
        return res.status(200).json({ sukoonMode: user.sukoonMode })
    } catch (error) {
        return sendServerError(res, error, "update-sukoon")
    }
}

export const createDilSeLetter = async (req, res) => {
    try {
        const recipient = await User.findById(req.body.recipientId).select("_id")
        if (!recipient) return res.status(404).json({ message: "Recipient not found" })
        const letter = await Letter.create({
            sender: req.userId,
            recipient: recipient._id,
            message: req.body.message,
            deliverAt: req.body.deliverAt
        })
        return res.status(201).json({ letterId: letter._id, deliverAt: letter.deliverAt })
    } catch (error) {
        return sendServerError(res, error, "create-letter")
    }
}

export const getQalbCard = async (req, res) => {
    try {
        const user = await User.findOne({ userName: req.params.userName })
            .select("name userName profileImage bio")
        if (!user) return res.status(404).json({ message: "Profile not found" })
        return res.status(200).json({
            title: `${user.name} (@${user.userName})`,
            profileUrl: `${req.protocol}://${req.get("host")}/profile/${encodeURIComponent(user.userName)}`,
            profileImage: user.profileImage,
            bio: user.bio
        })
    } catch (error) {
        return sendServerError(res, error, "get-qalb-card")
    }
}

export const saveConsent = async (req, res) => {
    try {
        const birthYear = req.body.birthYear
        const age = birthYear ? new Date().getFullYear() - birthYear : null
        const parentalConsentRequired = age !== null && age < 18
        const user = await User.findByIdAndUpdate(
            req.userId,
            {
                $set: {
                    "consent.ageConfirmed": req.body.ageConfirmed,
                    "consent.termsAcceptedAt": req.body.termsAccepted ? new Date() : undefined,
                    "consent.privacyAcceptedAt": req.body.privacyAccepted ? new Date() : undefined,
                    "consent.parentalConsentRequired": parentalConsentRequired,
                    "consent.parentalConsentStatus": parentalConsentRequired ? "pending" : "not-required"
                }
            },
            { returnDocument: "after" }
        )
        if (!user) return res.status(404).json({ message: "User not found" })
        return res.status(200).json({
            consentRecorded: true,
            parentalConsentRequired
        })
    } catch (error) {
        return sendServerError(res, error, "save-consent")
    }
}

export const exportAccount = async (req, res) => {
    try {
        const user = await User.findById(req.userId)
        if (!user) return res.status(404).json({ message: "User not found" })
        const [posts, loops, stories, messages, notifications, youtubeConnection, youtubeVideos] = await Promise.all([
            Post.find({ author: req.userId }).lean(),
            Loop.find({ author: req.userId }).lean(),
            Story.find({ author: req.userId }).lean(),
            Message.find({ sender: req.userId }).lean(),
            Notification.find({ receiver: req.userId }).lean(),
            YouTubeConnection.findOne({ userId: req.userId })
                .select("channelId channelTitle channelThumbnail lastSyncedAt")
                .lean(),
            YouTubeVideo.find({ userId: req.userId, expiresAt: { $gt: new Date() } })
                .select("videoId title description thumbnailUrl duration publishedAt privacyStatus isShort")
                .lean()
        ])
        return res.status(200).json({
            exportedAt: new Date().toISOString(),
            profile: user.toObject(),
            posts,
            loops,
            stories,
            messages,
            notifications,
            youtube: {
                channel: youtubeConnection || null,
                videos: youtubeVideos
            }
        })
    } catch (error) {
        return sendServerError(res, error, "export-account")
    }
}

export const deactivateAccount = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.userId,
            { $set: { accountStatus: "deactivated" }, $inc: { sessionVersion: 1 } },
            { returnDocument: "after" }
        ).select("+sessionVersion")
        if (!user) return res.status(404).json({ message: "User not found" })
        res.clearCookie("token", getAuthCookieOptions())
        return res.status(200).json({ message: "Account deactivated" })
    } catch (error) {
        return sendServerError(res, error, "deactivate-account")
    }
}

export const deleteAccount = async (req, res) => {
    try {
        const user = await User.findById(req.userId)
        if (!user) return res.status(404).json({ message: "User not found" })

        await revokeYouTubeForAccountDeletion(req.userId)
        const [posts, loops, stories] = await Promise.all([
            Post.find({ author: req.userId }).select("media"),
            Loop.find({ author: req.userId }).select("media"),
            Story.find({ author: req.userId }).select("media")
        ])
        await Promise.all([
            ...posts.map((item) => deleteCloudinaryMedia(item.media)),
            ...loops.map((item) => deleteCloudinaryMedia(item.media)),
            ...stories.map((item) => deleteCloudinaryMedia(item.media)),
            deleteCloudinaryMedia(user.profileImage)
        ])
        await Promise.all([
            Post.deleteMany({ author: req.userId }),
            Loop.deleteMany({ author: req.userId }),
            Story.deleteMany({ author: req.userId }),
            Message.deleteMany({ $or: [{ sender: req.userId }, { receiver: req.userId }] }),
            Conversation.deleteMany({ participants: req.userId }),
            Notification.deleteMany({ $or: [{ sender: req.userId }, { receiver: req.userId }] }),
            User.updateMany({}, { $pull: { followers: req.userId, following: req.userId, blockedUsers: req.userId, mutedUsers: req.userId, restrictedUsers: req.userId, followRequests: req.userId } }),
            User.findByIdAndDelete(req.userId)
        ])
        res.clearCookie("token", getAuthCookieOptions())
        return res.status(200).json({ message: "Account and associated data deleted" })
    } catch (error) {
        return sendServerError(res, error, "delete-account")
    }
}

export const getAllNotifications = async (req, res) => {
    try {
        const notifications = await getNotificationsForUser(req.userId)
        return res.status(200).json(notifications)
    } catch (error) {
        return sendServerError(res, error, "get-notifications")
    }
}

export const markAsRead = async (req, res) => {
    try {
        const notificationIds = req.body.notificationId
        const ids = Array.isArray(notificationIds) ? notificationIds : [notificationIds]
        await markUserNotificationsAsRead(req.userId, ids)
        return res.status(200).json({ message: "Marked as read" })
    } catch (error) {
        return sendServerError(res, error, "mark-notifications-read")
    }
}
