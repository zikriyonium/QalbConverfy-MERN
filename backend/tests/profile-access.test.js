import test from "node:test"
import assert from "node:assert/strict"
import User from "../models/user.model.js"
import Post from "../models/post.model.js"
import Loop from "../models/loop.model.js"
import { getCurrentUser, getProfile } from "../controllers/user.controllers.js"

const makeQuery = (value) => ({
    select() { return this },
    sort() { return this },
    limit() { return this },
    populate() { return this },
    lean() { return Promise.resolve(value) }
})

const withModelStubs = async (stubs, run) => {
    const models = { User, Post, Loop }
    const originals = Object.fromEntries(
        Object.keys(stubs).map((key) => {
            const [modelName, methodName] = key.split(".")
            return [key, models[modelName][methodName]]
        })
    )

    try {
        for (const [key, implementation] of Object.entries(stubs)) {
            const [modelName, methodName] = key.split(".")
            models[modelName][methodName] = implementation
        }
        await run()
    } finally {
        for (const [key, implementation] of Object.entries(originals)) {
            const [modelName, methodName] = key.split(".")
            models[modelName][methodName] = implementation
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

test("current user response includes saved policy consent without exposing private fields", async () => {
    const acceptedAt = new Date("2026-12-19T00:00:00.000Z")
    const user = new User({
        name: "Current User",
        userName: "current_user",
        email: "private@example.test",
        consent: {
            ageConfirmed: true,
            termsAcceptedAt: acceptedAt,
            privacyAcceptedAt: acceptedAt,
            parentalConsentRequired: false,
            parentalConsentStatus: "not-required"
        }
    })
    const response = makeResponse()

    await withModelStubs({
        "User.findById": () => ({
            populate() {
                return Promise.resolve(user)
            }
        })
    }, async () => {
        await getCurrentUser({ userId: user._id }, response)
    })

    assert.equal(response.statusCode, 200)
    assert.equal(response.body.consent.ageConfirmed, true)
    assert.equal(response.body.consent.termsAcceptedAt.toISOString(), acceptedAt.toISOString())
    assert.equal(response.body.consent.privacyAcceptedAt.toISOString(), acceptedAt.toISOString())
    assert.equal(Object.hasOwn(response.body, "email"), false)
})

test("private profile viewers receive counts without content or account-private fields", async () => {
    const response = makeResponse()
    await withModelStubs({
        "User.findOne": () => makeQuery({
            _id: "private-profile-id",
            name: "Private Person",
            userName: "PrivateUser",
            email: "private@example.test",
            role: "admin",
            accountStatus: "active",
            isPrivate: true,
            followers: ["other-follower"],
            following: ["other-following"],
            followRequests: []
        }),
        "User.exists": async () => null,
        "Post.countDocuments": async () => 4,
        "Loop.countDocuments": async () => 2,
        "Post.find": () => assert.fail("private posts must not be queried"),
        "Loop.find": () => assert.fail("private loops must not be queried")
    }, async () => {
        await getProfile({ params: { userName: "privateuser" }, userId: "viewer-id" }, response)
    })

    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.body.counts, { posts: 4, loops: 2, followers: 1, following: 1 })
    assert.deepEqual(response.body.posts, [])
    assert.deepEqual(response.body.loops, [])
    assert.deepEqual(response.body.saved, [])
    assert.deepEqual(response.body.relationship, { isSelf: false, following: false, requested: false })
    for (const key of ["email", "gender", "role", "accountStatus", "blockedUsers", "followRequests"]) {
        assert.equal(Object.hasOwn(response.body, key), false, `${key} must not be returned`)
    }
})

test("blocked viewers receive no profile content or counts", async () => {
    const response = makeResponse()
    await withModelStubs({
        "User.findOne": () => makeQuery({
            _id: "blocked-profile-id",
            userName: "BlockedUser",
            accountStatus: "active",
            isPrivate: false,
            followers: [],
            following: [],
            followRequests: []
        }),
        "User.exists": async () => true,
        "Post.countDocuments": () => assert.fail("blocked profile counts must not be queried"),
        "Loop.countDocuments": () => assert.fail("blocked profile counts must not be queried"),
        "Post.find": () => assert.fail("blocked profile posts must not be queried"),
        "Loop.find": () => assert.fail("blocked profile loops must not be queried")
    }, async () => {
        await getProfile({ params: { userName: "BlockedUser" }, userId: "viewer-id" }, response)
    })

    assert.equal(response.statusCode, 404)
    assert.deepEqual(response.body, { message: "User not found" })
})

test("public profile content is populated with safe author data", async () => {
    const response = makeResponse()
    const posts = [{
        _id: "post-id",
        media: "https://media.example.test/post.jpg",
        author: { _id: "profile-id", userName: "PublicUser" }
    }]
    const loops = [{
        _id: "loop-id",
        media: "https://media.example.test/loop.mp4",
        author: { _id: "profile-id", userName: "PublicUser" }
    }]
    await withModelStubs({
        "User.findOne": (filter) => {
            assert.equal(filter.userName.test("publicuser"), true)
            return makeQuery({
                _id: "profile-id",
                name: "Public Person",
                userName: "PublicUser",
                email: "private@example.test",
                gender: "private gender",
                role: "admin",
                accountStatus: "active",
                isPrivate: false,
                followers: ["viewer-id"],
                following: [],
                followRequests: []
            })
        },
        "User.exists": async () => null,
        "User.findById": () => assert.fail("another user's saved list must not be queried"),
        "Post.countDocuments": async () => 1,
        "Loop.countDocuments": async () => 1,
        "Post.find": (filter) => {
            assert.deepEqual(filter, { author: "profile-id", draft: false })
            return makeQuery(posts)
        },
        "Loop.find": (filter) => {
            assert.deepEqual(filter, { author: "profile-id" })
            return makeQuery(loops)
        }
    }, async () => {
        await getProfile({ params: { userName: "publicuser" }, userId: "viewer-id" }, response)
    })

    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.body.counts, { posts: 1, loops: 1, followers: 1, following: 0 })
    assert.equal(response.body.relationship.following, true)
    assert.equal(response.body.posts[0].author.userName, "PublicUser")
    assert.equal(response.body.loops[0].author.userName, "PublicUser")
    assert.deepEqual(response.body.saved, [])
    assert.equal(Object.hasOwn(response.body, "email"), false)
    assert.equal(Object.hasOwn(response.body, "gender"), false)
    assert.equal(Object.hasOwn(response.body, "role"), false)
})

test("owner profile can load its saved posts", async () => {
    const response = makeResponse()
    const savedPost = { _id: "saved-post-id", media: "https://media.example.test/saved.jpg" }
    await withModelStubs({
        "User.findOne": () => makeQuery({
            _id: "owner-id",
            name: "Owner",
            userName: "OwnerUser",
            accountStatus: "active",
            isPrivate: true,
            followers: [],
            following: [],
            followRequests: []
        }),
        "Post.countDocuments": async () => 1,
        "Loop.countDocuments": async () => 0,
        "Post.find": (filter) => makeQuery(
            filter._id ? [savedPost] : [{ _id: "own-post-id", media: "https://media.example.test/post.jpg" }]
        ),
        "Loop.find": () => makeQuery([]),
        "User.findById": () => makeQuery({ saved: ["saved-post-id"] })
    }, async () => {
        await getProfile({ params: { userName: "owneruser" }, userId: "owner-id" }, response)
    })

    assert.equal(response.statusCode, 200)
    assert.equal(response.body.relationship.isSelf, true)
    assert.deepEqual(response.body.saved, [savedPost])
})
