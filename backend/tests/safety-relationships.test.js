import test from "node:test"
import assert from "node:assert/strict"
import { serializeRelationshipUsers } from "../modules/safety/service.js"

test("safety relationship summaries expose only public account fields", () => {
    const result = serializeRelationshipUsers([
        {
            _id: "user-1",
            name: "Arman",
            userName: "arman",
            profileImage: "https://example.test/avatar.webp",
            email: "private@example.test",
            password: "must-not-serialize"
        },
        null
    ])

    assert.deepEqual(result, [{
        _id: "user-1",
        name: "Arman",
        userName: "arman",
        profileImage: "https://example.test/avatar.webp"
    }])
})
