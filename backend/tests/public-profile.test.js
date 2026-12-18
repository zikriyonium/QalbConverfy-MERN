import test from "node:test"
import assert from "node:assert/strict"
import User from "../models/user.model.js"
import Post from "../models/post.model.js"
import Loop from "../models/loop.model.js"
import YouTubeConnection from "../models/youtube-connection.model.js"
import YouTubeVideo from "../models/youtube-video.model.js"
import { getPublicProfile } from "../controllers/user.controllers.js"
import { userNameParamsSchema } from "../modules/users/schema.js"

const makeQuery = (value) => ({
    select() { return this },
    sort() { return this },
    limit() { return this },
    lean() { return Promise.resolve(value) }
})

const withModelStubs = async (stubs, run) => {
    const originals = Object.fromEntries(
        Object.keys(stubs).map((key) => {
            const [modelName, methodName] = key.split(".")
            const model = { User, Post, Loop, YouTubeConnection, YouTubeVideo }[modelName]
            return [key, model[methodName]]
        })
    )

    try {
        for (const [key, implementation] of Object.entries(stubs)) {
            const [modelName, methodName] = key.split(".")
            const model = { User, Post, Loop, YouTubeConnection, YouTubeVideo }[modelName]
            model[methodName] = implementation
        }
        await run()
    } finally {
        for (const [key, implementation] of Object.entries(originals)) {
            const [modelName, methodName] = key.split(".")
            const model = { User, Post, Loop, YouTubeConnection, YouTubeVideo }[modelName]
            model[methodName] = implementation
        }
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

test("public profile params accept mixed case usernames and reject invalid names", () => {
    assert.equal(userNameParamsSchema.safeParse({ userName: "Mixed.Name_7" }).success, true)
    assert.equal(userNameParamsSchema.safeParse({ userName: "API" }).success, false)
    assert.equal(userNameParamsSchema.safeParse({ userName: "bad/name" }).success, false)
})

test("public profile endpoint returns an allowlisted DTO without ids or private fields", async () => {
    const user = {
        _id: "internal-user-id",
        name: "Public Person",
        userName: "MixedUser",
        email: "private@example.test",
        gender: "private gender",
        role: "admin",
        accountStatus: "active",
        blockedUsers: ["blocked-user-id"],
        followRequests: ["requester-id"],
        profileImage: "https://images.example.test/profile.jpg",
        bio: "A public bio",
        isPrivate: false,
        followers: ["follower-id"],
        following: ["following-id"]
    }
    const response = makeResponse()

    await withModelStubs({
        "User.findOne": (filter) => {
            assert.equal(filter.userName.test("mixeduser"), true)
            return makeQuery(user)
        },
        "User.exists": async () => null,
        "Post.countDocuments": async () => 1,
        "Loop.countDocuments": async () => 1,
        "Post.find": () => makeQuery([{
            _id: "internal-post-id",
            author: "internal-user-id",
            media: "https://images.example.test/post.jpg",
            mediaType: "image",
            caption: "Public post",
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
            mediaItems: [{ altText: "A public image" }],
            likes: ["private-like-id"]
        }]),
        "Loop.find": () => makeQuery([{
            _id: "internal-loop-id",
            author: "internal-user-id",
            media: "https://images.example.test/loop.mp4",
            thumbnails: ["https://images.example.test/loop.jpg"],
            caption: "Public loop",
            createdAt: new Date("2026-01-02T00:00:00.000Z")
        }]),
        "YouTubeConnection.findOne": () => makeQuery({ channelTitle: "Public channel" }),
        "YouTubeVideo.find": () => makeQuery([{
            videoId: "abcdefghijk",
            title: "Public YouTube video",
            description: "Video description",
            thumbnailUrl: "https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg",
            duration: "PT2M",
            publishedAt: new Date("2026-01-03T00:00:00.000Z"),
            isShort: false
        }])
    }, async () => {
        await getPublicProfile({ params: { userName: "mixeduser" } }, response)
    })

    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.body.counts, { posts: 1, loops: 1, followers: 1, following: 1 })
    assert.equal(response.body.name, "Public Person")
    assert.equal(response.body.posts[0].altText, "A public image")
    assert.equal(response.body.loops[0].thumbnail, "https://images.example.test/loop.jpg")
    assert.equal(response.body.youtubeChannelTitle, "Public channel")
    assert.equal(response.body.youtubeVideos[0].videoId, "abcdefghijk")
    assert.equal(JSON.stringify(response.body).includes("private@example.test"), false)
    for (const key of ["_id", "id", "email", "gender", "role", "accountStatus", "blockedUsers", "followRequests"]) {
        assert.equal(Object.hasOwn(response.body, key), false, `${key} must not be public`)
    }
    for (const item of [...response.body.posts, ...response.body.loops]) {
        assert.equal(Object.hasOwn(item, "_id"), false)
        assert.equal(Object.hasOwn(item, "author"), false)
    }
    assert.equal(Object.hasOwn(response.body.youtubeVideos[0], "userId"), false)
})

test("private profile endpoint returns summary counts but does not query or expose content", async () => {
    const user = {
        _id: "internal-private-id",
        name: "Private Person",
        userName: "privateuser",
        accountStatus: "active",
        isPrivate: true,
        followers: ["one", "two"],
        following: ["three"],
        followRequests: []
    }
    const response = makeResponse()

    await withModelStubs({
        "User.findOne": () => makeQuery(user),
        "Post.countDocuments": async () => 4,
        "Loop.countDocuments": async () => 2,
        "Post.find": () => assert.fail("private posts must not be fetched"),
        "Loop.find": () => assert.fail("private loops must not be fetched")
    }, async () => {
        await getPublicProfile({ params: { userName: "privateuser" } }, response)
    })

    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.body.counts, { posts: 4, loops: 2, followers: 2, following: 1 })
    assert.deepEqual(response.body.posts, [])
    assert.deepEqual(response.body.loops, [])
    assert.deepEqual(response.body.youtubeVideos, [])
    assert.equal(response.body.youtubeChannelTitle, null)
    assert.equal(response.body.isPrivate, true)
    assert.equal(Object.hasOwn(response.body, "_id"), false)
})

test("blocked authenticated viewers receive no public profile data", async () => {
    const response = makeResponse()
    let contentCountsQueried = false

    await withModelStubs({
        "User.findOne": () => makeQuery({
            _id: "target-id",
            userName: "target",
            accountStatus: "active",
            isPrivate: false,
            followers: [],
            following: [],
            followRequests: []
        }),
        "User.exists": async () => true,
        "Post.countDocuments": async () => {
            contentCountsQueried = true
            return 0
        },
        "Loop.countDocuments": async () => 0
    }, async () => {
        await getPublicProfile({ params: { userName: "target" }, userId: "viewer-id" }, response)
    })

    assert.equal(response.statusCode, 404)
    assert.deepEqual(response.body, { message: "User not found" })
    assert.equal(contentCountsQueried, false)
})
