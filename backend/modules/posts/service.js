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

export const getPost = (postId) => findPostById(postId)
export const getPosts = (filter) => findPosts(filter)
export const publishPost = (fields) => createPost(fields)
export const getPostPage = (cursor, limit) => findPostPage(cursor, limit)
export const editPost = (postId, fields) => updatePost(postId, fields)
export const removePost = (postId) => deletePost(postId)
export const publishPostDraft = (postId) => publishDraftPost(postId)
export const getTrendingPosts = (limit) => findTrendingPosts(limit)
export const getPostsByHashtag = (hashtag, limit) => findPostsByHashtag(hashtag, limit)
