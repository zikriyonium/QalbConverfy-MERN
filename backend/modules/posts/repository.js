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
