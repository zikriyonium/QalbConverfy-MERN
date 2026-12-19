import test from "node:test"
import assert from "node:assert/strict"
import User from "../models/user.model.js"
import Post from "../models/post.model.js"
import { search } from "../modules/search/controller.js"
import { relationshipSearchQuerySchema, searchQuerySchema } from "../modules/search/schema.js"

const makeQuery = (value) => ({
    select() { return this },
    sort() { return this },
    limit() { return this },
    populate() { return this },
    lean() { return Promise.resolve(value) },
    then(resolve, reject) { return Promise.resolve(value).then(resolve, reject) }
})

const withUserStubs = async (stubs, run) => {
    const originals = Object.fromEntries(
        Object.keys(stubs).map((name) => [name, User[name]])
    )
    try {
        Object.entries(stubs).forEach(([name, implementation]) => {
            User[name] = implementation
        })
        await run()
    } finally {
        Object.entries(originals).forEach(([name, implementation]) => {
            User[name] = implementation
        })
    }
}

const withSearchModelStubs = async (stubs, run) => {
    const models = { User, Post }
    const originals = Object.fromEntries(
        Object.keys(stubs).map((key) => {
            const [modelName, methodName] = key.split(".")
            return [key, models[modelName][methodName]]
        })
    )
    try {
        Object.entries(stubs).forEach(([key, implementation]) => {
            const [modelName, methodName] = key.split(".")
            models[modelName][methodName] = implementation
        })
        await run()
    } finally {
        Object.entries(originals).forEach(([key, implementation]) => {
            const [modelName, methodName] = key.split(".")
            models[modelName][methodName] = implementation
        })
    }
}

const makeResponse = () => ({
    statusCode: 200,
    body: null,
    status(code) {
        this.statusCode = code
        return this
    },
    json(body) {
        this.body = body
        return this
    }
})

test("search query schemas validate filters, cursors, and relationship direction", () => {
    assert.equal(searchQuerySchema.safeParse({ type: "accounts", query: "Arman", limit: "20" }).success, true)
    assert.equal(searchQuerySchema.safeParse({ type: "accounts", query: "a", cursor: "not-an-id" }).success, false)
    assert.equal(relationshipSearchQuerySchema.safeParse({ direction: "followers", query: "" }).success, true)
    assert.equal(relationshipSearchQuerySchema.safeParse({ direction: "all" }).success, false)
})

test("anonymous users cannot search private content categories", async () => {
    const response = makeResponse()
    await search({
        validatedQuery: { type: "posts", query: "hello", limit: 20 },
        userId: null
    }, response)
    assert.equal(response.statusCode, 401)
    assert.deepEqual(response.body, { message: "Authentication required" })
})

test("account search excludes blocked users and returns only safe public fields", async () => {
    const response = makeResponse()
    const blockedId = "222222222222222222222222"
    const viewerId = "111111111111111111111111"
    const targetId = "333333333333333333333333"
    let accountFilter

    await withUserStubs({
        findById: () => makeQuery({ following: [], followers: [], blockedUsers: [blockedId] }),
        find: (filter) => {
            if (filter.blockedUsers) return makeQuery([])
            accountFilter = filter
            return makeQuery([{
                _id: targetId,
                name: "Public Person",
                userName: "publicperson",
                email: "private@example.test",
                profileImage: null,
                isPrivate: false,
                isVerified: true,
                followRequests: [viewerId]
            }])
        }
    }, async () => {
        await search({
            validatedQuery: { type: "accounts", query: "public", limit: 20 },
            userId: viewerId
        }, response)
    })

    assert.equal(response.statusCode, 200)
    const blockClause = accountFilter.$and.find((clause) => clause._id)
    assert.equal(blockClause._id.$nin.includes(blockedId), true)
    assert.equal(response.body.items[0].isRequested, true)
    assert.equal(Object.hasOwn(response.body.items[0], "email"), false)
})

test("account search accepts usernames with an @ prefix", async () => {
    const response = makeResponse()
    const viewerId = "111111111111111111111111"
    let accountFilter

    await withUserStubs({
        findById: () => makeQuery({ following: [], followers: [], blockedUsers: [] }),
        find: (filter) => {
            if (filter.blockedUsers) return makeQuery([])
            accountFilter = filter
            return makeQuery([])
        }
    }, async () => {
        await search({
            validatedQuery: { type: "accounts", query: "@publicperson", limit: 20 },
            userId: viewerId
        }, response)
    })

    const usernameClause = accountFilter.$and.find((clause) =>
        clause.$or?.some((field) => field.userName)
    )
    assert.equal(response.statusCode, 200)
    assert.equal(usernameClause.$or[1].userName.source, "publicperson")
})

test("anonymous account search returns public fields without internal user IDs", async () => {
    const response = makeResponse()
    let accountFilter
    await withUserStubs({
        find: (filter) => {
            accountFilter = filter
            return makeQuery([{
                _id: "333333333333333333333333",
                name: "Public Person",
                userName: "publicperson",
                email: "private@example.test",
                isPrivate: false,
                role: "admin",
                blockedUsers: ["private-block-id"]
            }])
        }
    }, async () => {
        await search({
            validatedQuery: { type: "accounts", query: "public", limit: 20 },
            userId: null
        }, response)
    })

    assert.equal(response.statusCode, 200)
    assert.equal(accountFilter.$and.some((clause) => clause.isPrivate?.$ne === true), true)
    assert.equal(Object.hasOwn(response.body.items[0], "_id"), false)
    assert.equal(Object.hasOwn(response.body.items[0], "email"), false)
    assert.equal(Object.hasOwn(response.body.items[0], "role"), false)
})

test("content search excludes comments authored by users blocked by the viewer", async () => {
    const response = makeResponse()
    const viewerId = "111111111111111111111111"
    const blockedId = "222222222222222222222222"
    const postAuthorId = "333333333333333333333333"
    const safeCommenterId = "444444444444444444444444"

    await withSearchModelStubs({
        "User.findById": () => makeQuery({ following: [], followers: [], blockedUsers: [blockedId] }),
        "User.find": (filter) => filter.blockedUsers
            ? makeQuery([])
            : makeQuery([{ _id: postAuthorId }]),
        "Post.find": () => makeQuery([{
            _id: "555555555555555555555555",
            media: "https://media.example.test/post.jpg",
            mediaType: "image",
            author: { _id: postAuthorId, name: "Post author", userName: "postauthor" },
            likes: [],
            comments: [
                { author: { _id: blockedId, name: "Blocked user", userName: "blocked" }, message: "Hidden comment" },
                { author: { _id: safeCommenterId, name: "Safe user", userName: "safe" }, message: "Visible comment" }
            ]
        }])
    }, async () => {
        await search({
            validatedQuery: { type: "posts", query: "post", limit: 20 },
            userId: viewerId
        }, response)
    })

    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.body.items[0].comments.map((comment) => comment.message), ["Visible comment"])
})
