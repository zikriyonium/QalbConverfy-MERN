import { createLoop, findLoopById, findLoopPage, findLoops } from "./repository.js"

export const getLoop = (loopId) => findLoopById(loopId)
export const getLoops = (filter) => findLoops(filter)
export const publishLoop = (fields) => createLoop(fields)
export const getLoopPage = (cursor, limit) => findLoopPage(cursor, limit)
