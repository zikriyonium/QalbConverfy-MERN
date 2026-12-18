import Post from "../../models/post.model.js"

const parallelArrayIndexKey = {
    views: -1,
    likes: -1,
    createdAt: -1
}

export const dropUnsupportedPostIndex = async (collection = Post.collection) => {
    let indexes
    try {
        indexes = await collection.indexes()
    } catch (error) {
        if (error?.code === 26) {
            return false
        }
        throw error
    }

    const unsupportedIndex = indexes.find((index) => {
        const key = index.key || {}
        return Object.keys(key).length === Object.keys(parallelArrayIndexKey).length
            && Object.entries(parallelArrayIndexKey).every(([field, direction]) => key[field] === direction)
    })

    if (!unsupportedIndex) {
        return false
    }

    await collection.dropIndex(unsupportedIndex.name)
    return true
}
