import Post from "../../models/post.model.js"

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
    Post.findByIdAndUpdate(postId, { $set: fields }, { new: true, runValidators: true })
export const deletePost = (postId) => Post.findByIdAndDelete(postId)
export const publishDraftPost = (postId) =>
    Post.findByIdAndUpdate(postId, { $set: { draft: false } }, { new: true })
export const findTrendingPosts = (limit, authorIds) =>
    Post.find({ draft: false, author: { $in: authorIds } })
        .sort({ views: -1, likes: -1, createdAt: -1 })
        .limit(limit)
        .populate("author", "name userName profileImage isPrivate")
        .populate("comments.author", "name userName profileImage")
export const findPostsByHashtag = (hashtag, limit, authorIds) =>
    Post.find({ draft: false, author: { $in: authorIds }, hashtags: hashtag.toLowerCase() })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate("author", "name userName profileImage isPrivate")
        .populate("comments.author", "name userName profileImage")
