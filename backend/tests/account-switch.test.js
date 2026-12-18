import test from "node:test"
import assert from "node:assert/strict"
import bcrypt from "bcryptjs"
import User from "../models/user.model.js"
import { switchAccount } from "../controllers/auth.controllers.js"
import authRouter from "../modules/auth/routes.js"
import { signInSchema } from "../modules/auth/schema.js"

test("account switching route is authenticated, rate limited, and validates credentials", () => {
    const routeLayer = authRouter.stack.find((layer) => layer.route?.path === "/switch")
    assert.ok(routeLayer)
    assert.equal(routeLayer.route.methods.post, true)
    assert.equal(routeLayer.route.stack.length, 4)
    assert.equal(routeLayer.route.stack[0].handle.name, "isAuth")
    assert.equal(routeLayer.route.stack.at(-1).handle.name, "switchAccount")
    assert.equal(signInSchema.safeParse({ userName: "second.account", password: "valid-password" }).success, true)
    assert.equal(signInSchema.safeParse({ userName: "second.account", password: "" }).success, false)
})

test("account switching rejects incorrect target credentials without changing the session", async () => {
    const originalFindOne = User.findOne
    const passwordHash = await bcrypt.hash("correct-password", 4)
    let cookieChanged = false
    const response = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code
            return this
        },
        json(body) {
            this.body = body
            return this
        },
        cookie() {
            cookieChanged = true
            return this
        }
    }

    User.findOne = () => ({
        select: async () => ({
            password: passwordHash,
            passwordAuthEnabled: true,
            accountStatus: "active"
        })
    })
    try {
        await switchAccount({
            body: { userName: "second.account", password: "incorrect-password" }
        }, response)
    } finally {
        User.findOne = originalFindOne
    }

    assert.equal(response.statusCode, 401)
    assert.deepEqual(response.body, { message: "Invalid username or password" })
    assert.equal(cookieChanged, false)
})
