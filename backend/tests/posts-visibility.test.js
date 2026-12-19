import test from "node:test"
import assert from "node:assert/strict"
import { filterBlockedPostComments } from "../modules/posts/service.js"

test("discovery removes comments and replies from blocked accounts", () => {
    const post = {
        _id: "post-1",
        comments: [
            {
                author: { _id: "visible-user", userName: "visible" },
                message: "keep",
                replies: [
                    { author: { _id: "blocked-user" }, message: "remove" },
                    { author: { _id: "visible-user" }, message: "keep reply" }
                ]
            },
            { author: { _id: "blocked-user" }, message: "remove" }
        ]
    }

    const result = filterBlockedPostComments(post, ["blocked-user"])

    assert.equal(result.comments.length, 1)
    assert.equal(result.comments[0].message, "keep")
    assert.deepEqual(result.comments[0].replies.map((reply) => reply.message), ["keep reply"])
    assert.equal(post.comments.length, 2)
})
