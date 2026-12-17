import { createPost, findPostById, findPostPage, findPosts } from "./repository.js"

export const getPost = (postId) => findPostById(postId)
export const getPosts = (filter) => findPosts(filter)
export const publishPost = (fields) => createPost(fields)
export const getPostPage = (cursor, limit) => findPostPage(cursor, limit)
