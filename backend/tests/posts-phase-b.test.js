import test from "node:test"
import assert from "node:assert/strict"
import {
    exploreQuerySchema,
    postEditSchema,
    postReplySchema,
    postUploadSchema,
    trendingQuerySchema
} from "../validation/schemas.js"
import { parseHashtags } from "../modules/posts/hashtags.js"
import Post from "../models/post.model.js"
import { dropUnsupportedPostIndex } from "../modules/posts/migrations.js"

test("post hashtag parsing lowercases and deduplicates tags", () => {
    assert.deepEqual(parseHashtags("#DilSeJudo #QalbConverfy #dilsejudo"), [
        "dilsejudo",
        "qalbconverfy"
    ])
    assert.deepEqual(parseHashtags("no hashtags"), [])
})

test("post schema does not declare a compound index over parallel array fields", () => {
    const parallelArrayIndex = Post.schema.indexes().find(([keys]) =>
        Object.hasOwn(keys, "views") && Object.hasOwn(keys, "likes")
    )
    assert.equal(parallelArrayIndex, undefined)
})

test("migration drops only the unsupported parallel-array post index", async () => {
    const dropped = []
    const collection = {
        async indexes() {
            return [
                { name: "_id_", key: { _id: 1 } },
                { name: "views_-1_likes_-1_createdAt_-1", key: { views: -1, likes: -1, createdAt: -1 } }
            ]
        },
        async dropIndex(name) {
            dropped.push(name)
        }
    }

    assert.equal(await dropUnsupportedPostIndex(collection), true)
    assert.deepEqual(dropped, ["views_-1_likes_-1_createdAt_-1"])
})

test("post index migration skips a collection that does not exist yet", async () => {
    const collection = {
        async indexes() {
            const error = new Error("namespace missing")
            error.code = 26
            throw error
        }
    }

    assert.equal(await dropUnsupportedPostIndex(collection), false)
})

test("post upload accepts additive phase B metadata", () => {
    assert.equal(postUploadSchema.safeParse({
        mediaType: "image",
        altText: "A mountain at sunrise",
        location: "Shimla",
        draft: "true",
        hashtags: "#mountains #india",
        pollQuestion: "Choose",
        pollOptions: "A|B"
    }).success, true)
})

test("post edit and comment reply schemas validate", () => {
    assert.equal(postEditSchema.safeParse({
        caption: "Updated caption",
        altText: "Updated alternative text",
        location: "Delhi"
    }).success, true)
    assert.equal(postReplySchema.safeParse({ message: "This is a reply" }).success, true)
    assert.equal(postReplySchema.safeParse({ message: "" }).success, false)
})

test("trending and explore query schemas bound pagination", () => {
    assert.equal(trendingQuerySchema.safeParse({ limit: "20" }).success, true)
    assert.equal(trendingQuerySchema.safeParse({ limit: "101" }).success, false)
    assert.equal(exploreQuerySchema.safeParse({ hashtag: "#india", limit: "20" }).success, true)
    assert.equal(exploreQuerySchema.safeParse({ hashtag: "india" }).success, false)
})
