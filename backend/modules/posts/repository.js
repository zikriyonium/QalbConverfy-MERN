import Post from "../../models/post.model.js"
import mongoose from "mongoose"

export const findPostById = (postId) => Post.findById(postId)
export const findPosts = (filter = {}) => Post.find(filter)
export const createPost = (fields) => Post.create(fields)
export const findPostPage = async (cursor, limit) => {
    const filter = cursor ? { _id: { $lt: cursor } } : {}
    const posts = await Post.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate("author", "name userName profileImage")
        .populate("comments.author", "name userName profileImage")
    const hasNextPage = posts.length > limit
    if (hasNextPage) {
        posts.pop()
    }

    return {
        items: posts,
        nextCursor: hasNextPage ? posts[posts.length - 1]._id.toString() : null
    }
}

export const updatePost = (postId, fields) =>
    Post.findByIdAndUpdate(postId, { $set: fields }, { returnDocument: "after", runValidators: true })
export const deletePost = (postId) => Post.findByIdAndDelete(postId)
export const publishDraftPost = (postId) =>
    Post.findByIdAndUpdate(postId, { $set: { draft: false } }, { returnDocument: "after" })
export const findTrendingPosts = async (limit, authorIds) => {
    const objectIds = authorIds.map((authorId) => new mongoose.Types.ObjectId(authorId))
    const posts = await Post.aggregate([
        { $match: { draft: false, author: { $in: objectIds } } },
        {
            $addFields: {
                _trendViews: { $cond: [{ $isArray: "$views" }, { $size: "$views" }, 0] },
                _trendLikes: { $cond: [{ $isArray: "$likes" }, { $size: "$likes" }, 0] }
            }
        },
        { $sort: { _trendViews: -1, _trendLikes: -1, createdAt: -1, _id: -1 } },
        { $limit: limit },
        { $project: { _trendViews: 0, _trendLikes: 0 } }
    ])
    return Post.populate(posts, [
        { path: "author", select: "name userName profileImage isPrivate" },
        { path: "comments.author", select: "name userName profileImage" }
    ])
}
export const findPostsByHashtag = (hashtag, limit, authorIds) =>
    Post.find({
        draft: false,
        author: { $in: authorIds },
        hashtags: hashtag.replace(/^#/, "").toLowerCase()
    })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate("author", "name userName profileImage isPrivate")
        .populate("comments.author", "name userName profileImage")
