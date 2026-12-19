import "dotenv/config"
import mongoose from "mongoose"
import "../models/user.model.js"
import "../models/post.model.js"
import "../models/loop.model.js"
import "../models/story.model.js"
import "../models/message.model.js"
import "../models/conversation.model.js"
import "../models/notification.model.js"
import connectDb from "../config/db.js"
import { dropUnsupportedPostIndex } from "../modules/posts/migrations.js"
import { dropUniqueEmailIndex } from "../modules/users/migrations.js"

try {
    await connectDb()
    await dropUnsupportedPostIndex()
    await dropUniqueEmailIndex()
    await Promise.all(Object.values(mongoose.models).map((model) => model.createIndexes()))
    console.info(JSON.stringify({
        level: "info",
        event: "indexes-created",
        models: Object.keys(mongoose.models)
    }))
} catch (error) {
    console.error(JSON.stringify({
        level: "error",
        event: "migration-failed",
        error: error.name
    }))
    process.exitCode = 1
} finally {
    await mongoose.disconnect()
}
