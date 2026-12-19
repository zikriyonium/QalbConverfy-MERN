import { Playlist, Payout, Subscription, Tip } from "../../models/creator.model.js"
import Loop from "../../models/loop.model.js"
import { sendServerError } from "../../utils/http.js"

export const subscribe = async (req, res) => {
    try {
        if (req.userId.toString() === req.body.creatorId) return res.status(400).json({ message: "You cannot subscribe to yourself" })
        const subscription = await Subscription.findOneAndUpdate(
            { creator: req.body.creatorId, subscriber: req.userId },
            { $set: { status: "active" } },
            { upsert: true, returnDocument: "after" }
        )
        return res.status(201).json(subscription)
    } catch (error) {
        return sendServerError(res, error, "creator-subscribe")
    }
}

export const unsubscribe = async (req, res) => {
    try {
        const subscription = await Subscription.findOneAndUpdate(
            { creator: req.params.creatorId, subscriber: req.userId },
            { $set: { status: "cancelled" } },
            { returnDocument: "after" }
        )
        if (!subscription) return res.status(404).json({ message: "Subscription not found" })
        return res.status(200).json(subscription)
    } catch (error) {
        return sendServerError(res, error, "creator-unsubscribe")
    }
}

export const getSubscriptionStatus = async (req, res) => {
    try {
        const subscription = await Subscription.findOne({
            creator: req.params.creatorId,
            subscriber: req.userId
        }).select("status")
        return res.status(200).json({
            subscribed: subscription?.status === "active",
            status: subscription?.status || "none"
        })
    } catch (error) {
        return sendServerError(res, error, "creator-subscription-status")
    }
}

export const createTip = async (req, res) => {
    try {
        if (!process.env.RAZORPAY_KEY_ID && req.body.provider === "razorpay") {
            return res.status(503).json({ message: "Razorpay is not configured" })
        }
        const tip = await Tip.create({
            sender: req.userId,
            creator: req.body.creatorId,
            amountPaise: req.body.amountPaise,
            provider: req.body.provider,
            status: "pending"
        })
        return res.status(201).json({ tipId: tip._id, status: tip.status })
    } catch (error) {
        return sendServerError(res, error, "create-tip")
    }
}

export const createPlaylist = async (req, res) => {
    try {
        const playlist = await Playlist.create({
            creator: req.userId,
            title: req.body.title,
            loops: req.body.loopIds || [],
            isPublic: req.body.isPublic !== false
        })
        return res.status(201).json(playlist)
    } catch (error) {
        return sendServerError(res, error, "create-playlist")
    }
}

export const recordWatch = async (req, res) => {
    try {
        const loop = await Loop.findById(req.params.loopId)
        if (!loop) return res.status(404).json({ message: "Video not found" })
        loop.watchHistory = loop.watchHistory || []
        loop.watchHistory = loop.watchHistory.filter((entry) =>
            entry.user.toString() !== req.userId.toString()
        )
        loop.watchHistory.push({ user: req.userId, progressSeconds: req.body.progressSeconds })
        await loop.save()
        return res.status(200).json({ recorded: true })
    } catch (error) {
        return sendServerError(res, error, "record-watch-history")
    }
}

export const creatorAnalytics = async (req, res) => {
    try {
        const [loops, subscribers, paidTips] = await Promise.all([
            Loop.find({ author: req.userId }).lean(),
            Subscription.countDocuments({ creator: req.userId, status: "active" }),
            Tip.aggregate([
                { $match: { creator: req.userId, status: "paid" } },
                { $group: { _id: null, amountPaise: { $sum: "$amountPaise" }, count: { $sum: 1 } } }
            ])
        ])
        const views = loops.reduce((total, loop) => total + (loop.watchHistory?.length || 0), 0)
        return res.status(200).json({
            loopCount: loops.length,
            watchEvents: views,
            subscriberCount: subscribers,
            paidTips: paidTips[0] || { amountPaise: 0, count: 0 }
        })
    } catch (error) {
        return sendServerError(res, error, "creator-analytics")
    }
}

export const requestPayout = async (req, res) => {
    try {
        const amountPaise = Number(req.body.amountPaise)
        if (!Number.isInteger(amountPaise) || amountPaise < 100) {
            return res.status(400).json({ message: "Invalid payout amount" })
        }
        const payout = await Payout.create({ creator: req.userId, amountPaise, status: "pending" })
        return res.status(201).json(payout)
    } catch (error) {
        return sendServerError(res, error, "request-payout")
    }
}
