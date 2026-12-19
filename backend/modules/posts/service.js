import {
    createPost,
    deletePost,
    findPostById,
    findPostPage,
    findPosts,
    findPostsByHashtag,
    findTrendingPosts,
    publishDraftPost,
    updatePost
} from "./repository.js"
import { getVisibleContentAuthors } from "../search/service.js"

const idString = (value) => String(value?._id || value || "")

export const filterBlockedPostComments = (post, blockedIds) => {
    const blocked = new Set(blockedIds.map(idString))
    const result = typeof post.toObject === "function" ? post.toObject() : { ...post }
    result.comments = (result.comments || [])
        .filter((comment) => comment.author && !blocked.has(idString(comment.author)))
        .map((comment) => ({
            ...comment,
            replies: (comment.replies || []).filter((reply) => reply.author && !blocked.has(idString(reply.author)))
        }))
    return result
}

const getVisiblePosts = async (viewerId, fetchPosts) => {
    const { authorIds, blockedIds } = await getVisibleContentAuthors(viewerId)
    if (!authorIds.length) return []
    const posts = await fetchPosts(authorIds)
    return posts.map((post) => filterBlockedPostComments(post, blockedIds))
}

export const getPost = (postId) => findPostById(postId)
export const getPosts = (filter) => findPosts(filter)
export const publishPost = (fields) => createPost(fields)
export const getPostPage = (cursor, limit) => findPostPage(cursor, limit)
export const editPost = (postId, fields) => updatePost(postId, fields)
export const removePost = (postId) => deletePost(postId)
export const publishPostDraft = (postId) => publishDraftPost(postId)
export const getTrendingPosts = (limit, viewerId) =>
    getVisiblePosts(viewerId, (authorIds) => findTrendingPosts(limit, authorIds))
export const getPostsByHashtag = (hashtag, limit, viewerId) =>
    getVisiblePosts(viewerId, (authorIds) => findPostsByHashtag(hashtag, limit, authorIds))
