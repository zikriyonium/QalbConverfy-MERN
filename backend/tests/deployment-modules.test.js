import test from "node:test"
import assert from "node:assert/strict"
import * as postRepository from "../modules/posts/repository.js"
import { signUpload } from "../config/cloudinary.js"
import postRouter from "../modules/posts/routes.js"
import userRouter from "../modules/users/routes.js"
import loopRouter from "../modules/loops/routes.js"
import storyRouter from "../modules/stories/routes.js"

test("post repository exports are available to the modular post service", () => {
    assert.equal(typeof postRouter, "function", "post routes must import successfully")
    assert.equal(typeof userRouter, "function", "user routes must import successfully")
    assert.equal(typeof loopRouter, "function", "loop routes must import successfully")
    assert.equal(typeof storyRouter, "function", "story routes must import successfully")
    for (const name of [
        "findPostById",
        "findPosts",
        "createPost",
        "findPostPage",
        "updatePost",
        "deletePost",
        "publishDraftPost",
        "findTrendingPosts",
        "findPostsByHashtag"
    ]) {
        assert.equal(typeof postRepository[name], "function", `${name} must be exported`)
    }
})

test("Cloudinary signing validates configuration and signs uploads without network access", () => {
    const names = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"]
    const previousValues = names.map((name) => process.env[name])

    try {
        for (const name of names) {
            delete process.env[name]
        }
        assert.throws(
            () => signUpload("test-user", "image"),
            (error) => error.code === "MEDIA_STORAGE_NOT_CONFIGURED"
                && error.statusCode === 503
        )

        process.env.CLOUDINARY_CLOUD_NAME = "test-cloud"
        process.env.CLOUDINARY_API_KEY = "test-api-key"
        process.env.CLOUDINARY_API_SECRET = "test-api-secret"
        const result = signUpload("test-user", "video")

        assert.equal(result.cloudName, "test-cloud")
        assert.equal(result.apiKey, "test-api-key")
        assert.equal(result.resourceType, "video")
        assert.match(result.signature, /^[a-f\d]+$/i)
    } finally {
        names.forEach((name, index) => {
            if (previousValues[index] === undefined) {
                delete process.env[name]
            } else {
                process.env[name] = previousValues[index]
            }
        })
    }
})
