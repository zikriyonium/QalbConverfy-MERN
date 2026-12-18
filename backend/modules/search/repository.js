import User from "../../models/user.model.js"
import Post from "../../models/post.model.js"
import Loop from "../../models/loop.model.js"

const withCursor = (filter, cursor) => cursor
    ? { $and: [filter, { _id: { $lt: cursor } }] }
    : filter

const paged = async (query, limit) => {
    const items = await query
    const hasMore = items.length > limit
    if (hasMore) items.pop()
    return {
        items,
        nextCursor: hasMore ? String(items.at(-1)?._id || "") : null
    }
}

export const findViewer = (userId) =>
    User.findById(userId)
        .select("following followers +blockedUsers")
        .lean()

export const findBlockers = (userId) =>
    User.find({ blockedUsers: userId })
        .select("_id")
        .lean()

export const findVisibleAuthors = (viewerId, followingIds, blockedIds) => {
    const visibility = viewerId
        ? { $or: [{ isPrivate: { $ne: true } }, { _id: { $in: [...followingIds, viewerId] } }] }
        : { isPrivate: { $ne: true } }

    return User.find({
        _id: { $nin: blockedIds },
        $and: [
            { $or: [{ accountStatus: "active" }, { accountStatus: { $exists: false } }] },
            visibility
        ]
    })
        .select("_id")
        .lean()
}

export const findAccountPage = (filter, cursor, limit) =>
    paged(
        User.find(withCursor(filter, cursor))
            .select("name userName profileImage isPrivate isVerified +followRequests")
            .sort({ _id: -1 })
            .limit(limit + 1)
            .lean(),
        limit
    )

export const findPostPage = (filter, cursor, limit) =>
    paged(
        Post.find(withCursor(filter, cursor))
            .select("media mediaType mediaItems caption hashtags location author likes comments createdAt")
            .sort({ _id: -1 })
            .limit(limit + 1)
            .populate("author", "name userName profileImage")
            .populate("comments.author", "name userName profileImage")
            .lean(),
        limit
    )

export const findLoopPage = (filter, cursor, limit) =>
    paged(
        Loop.find(withCursor(filter, cursor))
            .select("media caption thumbnails author likes comments createdAt")
            .sort({ _id: -1 })
            .limit(limit + 1)
            .populate("author", "name userName profileImage")
            .populate("comments.author", "name userName profileImage")
            .lean(),
        limit
    )

export const findHashtagPage = async (filter, cursor, limit) => {
    const pipeline = [
        { $match: filter },
        { $unwind: "$hashtags" },
        { $match: { hashtags: filter.hashtags } },
        { $group: { _id: "$hashtags", postCount: { $sum: 1 } } },
        ...(cursor ? [{ $match: { _id: { $gt: cursor } } }] : []),
        { $sort: { _id: 1 } },
        { $limit: limit + 1 }
    ]
    const items = await Post.aggregate(pipeline)
    const hasMore = items.length > limit
    if (hasMore) items.pop()
    return {
        items: items.map((item) => ({ tag: `#${item._id}`, postCount: item.postCount })),
        nextCursor: hasMore ? items.at(-1)?._id || null : null
    }
}

export const findRelationshipPage = (filter, cursor, limit) =>
    paged(
        User.find(withCursor(filter, cursor))
            .select("name userName profileImage isPrivate isVerified +followRequests")
            .sort({ _id: -1 })
            .limit(limit + 1)
            .lean(),
        limit
    )
