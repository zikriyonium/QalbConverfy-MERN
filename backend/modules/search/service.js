import {
    findAccountPage,
    findBlockers,
    findHashtagPage,
    findLoopPage,
    findPostPage,
    findRelationshipPage,
    findViewer,
    findVisibleAuthors
} from "./repository.js"

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
const activeAccounts = { $or: [{ accountStatus: "active" }, { accountStatus: { $exists: false } }] }
const idString = (value) => String(value?._id || value)
const normalizeTextSearch = (value) => value
    .replace(/^[@#]/, "")
    .replace(/[^\p{L}\p{N}_\s]/gu, " ")
    .trim()

const getViewerContext = async (viewerId) => {
    if (!viewerId) {
        return { followingIds: [], followerIds: [], blockedIds: [], viewerId: null }
    }

    const [viewer, blockers] = await Promise.all([
        findViewer(viewerId),
        findBlockers(viewerId)
    ])
    const followingIds = (viewer?.following || []).map(idString)
    const followerIds = (viewer?.followers || []).map(idString)
    const blockedIds = [...new Set([
        ...(viewer?.blockedUsers || []).map(idString),
        ...blockers.map(idString)
    ])]
    return { followingIds, followerIds, blockedIds, viewerId }
}

export const getVisibleContentAuthors = async (viewerId) => {
    const context = await getViewerContext(viewerId)
    const authors = await findVisibleAuthors(viewerId, context.followingIds, context.blockedIds)
    return {
        authorIds: authors.map(idString),
        blockedIds: context.blockedIds
    }
}

const safeAccount = (account, context) => ({
    ...(context.viewerId ? { _id: idString(account) } : {}),
    name: account.name || "",
    userName: account.userName,
    profileImage: account.profileImage || null,
    isPrivate: Boolean(account.isPrivate),
    isVerified: Boolean(account.isVerified),
    isFollowing: context.followingIds.includes(idString(account)),
    isRequested: (account.followRequests || []).some((id) => idString(id) === context.viewerId)
})

const safeAuthor = (author) => author ? {
    _id: idString(author),
    name: author.name || "",
    userName: author.userName || "",
    profileImage: author.profileImage || null
} : null

const safeComments = (comments, blockedIds) => (comments || [])
    .filter((comment) => comment.author && !blockedIds.includes(idString(comment.author)))
    .map((comment) => ({
        author: safeAuthor(comment.author),
        message: comment.message || ""
    }))

const safePost = (post, viewerId, blockedIds) => ({
    _id: idString(post),
    media: post.media,
    mediaType: post.mediaType,
    altText: post.mediaItems?.[0]?.altText || "",
    caption: post.caption || "",
    hashtags: post.hashtags || [],
    location: post.location?.name || "",
    likesCount: post.likes?.length || 0,
    isLiked: Boolean(viewerId && post.likes?.some((id) => idString(id) === viewerId)),
    likes: [],
    comments: safeComments(post.comments, blockedIds),
    createdAt: post.createdAt,
    author: safeAuthor(post.author)
})

const safeLoop = (loop, viewerId, blockedIds) => ({
    _id: idString(loop),
    media: loop.media,
    thumbnail: loop.thumbnails?.[0] || "",
    caption: loop.caption || "",
    likesCount: loop.likes?.length || 0,
    isLiked: Boolean(viewerId && loop.likes?.some((id) => idString(id) === viewerId)),
    likes: [],
    comments: safeComments(loop.comments, blockedIds),
    createdAt: loop.createdAt,
    author: safeAuthor(loop.author)
})

const searchUsers = async ({ query, cursor, limit, viewerId, context }) => {
    const normalizedQuery = query.trim().replace(/^@/, "")
    if (!normalizedQuery) return { items: [], nextCursor: null }
    const pattern = new RegExp(escapeRegex(normalizedQuery), "i")
    const clauses = [
        { $or: [{ name: pattern }, { userName: pattern }] },
        activeAccounts
    ]
    if (viewerId) {
        clauses.push({ _id: { $ne: viewerId, $nin: context.blockedIds } })
    } else {
        clauses.push({ isPrivate: { $ne: true } })
    }

    const page = await findAccountPage({ $and: clauses }, cursor, limit)
    return {
        ...page,
        items: page.items.map((account) => safeAccount(account, context))
    }
}

const searchPosts = async ({ query, cursor, limit, viewerId, context }) => {
    const textQuery = normalizeTextSearch(query)
    if (!textQuery) return { items: [], nextCursor: null }
    const authors = await findVisibleAuthors(viewerId, context.followingIds, context.blockedIds)
    const authorIds = authors.map(idString)
    if (authorIds.length === 0) return { items: [], nextCursor: null }

    const page = await findPostPage({
        draft: false,
        author: { $in: authorIds },
        $text: { $search: textQuery }
    }, cursor, limit)
    return { ...page, items: page.items.map((post) => safePost(post, viewerId, context.blockedIds)) }
}

const searchLoops = async ({ query, cursor, limit, viewerId, context }) => {
    const textQuery = normalizeTextSearch(query)
    if (!textQuery) return { items: [], nextCursor: null }
    const authors = await findVisibleAuthors(viewerId, context.followingIds, context.blockedIds)
    const authorIds = authors.map(idString)
    if (authorIds.length === 0) return { items: [], nextCursor: null }

    const page = await findLoopPage({
        author: { $in: authorIds },
        $text: { $search: textQuery }
    }, cursor, limit)
    return { ...page, items: page.items.map((loop) => safeLoop(loop, viewerId, context.blockedIds)) }
}

const searchHashtags = async ({ query, cursor, limit, viewerId, context }) => {
    const normalizedQuery = query.replace(/^#/, "").toLowerCase()
    if (!normalizedQuery) return { items: [], nextCursor: null }
    const pattern = new RegExp(`^${escapeRegex(normalizedQuery)}`)
    const authors = await findVisibleAuthors(viewerId, context.followingIds, context.blockedIds)
    const authorIds = authors.map(idString)
    if (authorIds.length === 0) return { items: [], nextCursor: null }

    return findHashtagPage({
        draft: false,
        author: { $in: authorIds },
        hashtags: { $regex: pattern }
    }, cursor, limit)
}

export const searchContent = async ({ type, query, cursor, limit, viewerId }) => {
    const context = await getViewerContext(viewerId)
    const parameters = { query, cursor, limit, viewerId, context }
    if (type === "accounts") return searchUsers(parameters)
    if (type === "posts") return searchPosts(parameters)
    if (type === "loops") return searchLoops(parameters)
    return searchHashtags(parameters)
}

export const searchRelationships = async ({ direction, query = "", cursor, limit, viewerId }) => {
    const context = await getViewerContext(viewerId)
    const relationIds = direction === "followers" ? context.followerIds : context.followingIds
    if (relationIds.length === 0) return { items: [], nextCursor: null }

    const clauses = [
        { _id: { $in: relationIds, $nin: context.blockedIds } },
        activeAccounts
    ]
    if (query) {
        const pattern = new RegExp(escapeRegex(query), "i")
        clauses.push({ $or: [{ name: pattern }, { userName: pattern }] })
    }
    const page = await findRelationshipPage({ $and: clauses }, cursor, limit)
    return {
        ...page,
        items: page.items.map((account) => safeAccount(account, context))
    }
}
