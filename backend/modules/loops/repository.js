import Loop from "../../models/loop.model.js"

export const findLoopById = (loopId) => Loop.findById(loopId)
export const findLoops = (filter = {}) => Loop.find(filter)
export const createLoop = (fields) => Loop.create(fields)
export const findLoopPage = async (cursor, limit) => {
    const filter = cursor ? { _id: { $lt: cursor } } : {}
    const loops = await Loop.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate("author", "name userName profileImage")
        .populate("comments.author", "name userName profileImage")
    const hasNextPage = loops.length > limit
    if (hasNextPage) {
        loops.pop()
    }

    return {
        items: loops,
        nextCursor: hasNextPage ? loops[loops.length - 1]._id.toString() : null
    }
}
