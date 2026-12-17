import "dotenv/config"
import { Worker } from "bullmq"
import { connectRedis, redisClient } from "./shared/redis.js"
import { sendEmail } from "./config/Mail.js"

const startWorker = async () => {
    if (!redisClient) {
        throw new Error("REDIS_URL is required to run the worker")
    }

    await connectRedis()
    const worker = new Worker(
        "qalb-email",
        async (job) => {
            await sendEmail({ type: job.name, ...job.data })
        },
        { connection: redisClient.duplicate() }
    )

    worker.on("completed", (job) => {
        console.info(JSON.stringify({
            level: "info",
            timestamp: new Date().toISOString(),
            event: "email-job-completed",
            jobId: job.id
        }))
    })
    worker.on("failed", (job, error) => {
        console.error(JSON.stringify({
            level: "error",
            timestamp: new Date().toISOString(),
            event: "email-job-failed",
            jobId: job?.id,
            error: error.name
        }))
    })

    return worker
}

startWorker().catch((error) => {
    console.error(JSON.stringify({
        level: "error",
        timestamp: new Date().toISOString(),
        event: "worker-start-failed",
        error: error.name
    }))
    process.exitCode = 1
})
