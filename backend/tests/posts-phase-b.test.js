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

test("post hashtag parsing lowercases and deduplicates tags", () => {
    assert.deepEqual(parseHashtags("#DilSeJudo #QalbConverfy #dilsejudo"), [
        "dilsejudo",
        "qalbconverfy"
    ])
    assert.deepEqual(parseHashtags("no hashtags"), [])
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
