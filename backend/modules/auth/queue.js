import { Queue } from "bullmq"
import { redisClient } from "../../shared/redis.js"
import { sendEmail } from "../../config/Mail.js"

export const isEmailQueueEnabled = (environment = process.env) =>
    environment.EMAIL_QUEUE_ENABLED === "true"

export const emailQueue = redisClient && isEmailQueueEnabled()
    ? new Queue("qalb-email", { connection: redisClient.duplicate() })
    : null

export const deliverEmail = async (type, payload) => {
    if (!process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) {
        throw new Error("Brevo email settings are missing")
    }

    if (!emailQueue) {
        await sendEmail({ type, ...payload })
        return "sent"
    }

    await emailQueue.add(
        type,
        payload,
        {
            attempts: 3,
            backoff: { type: "exponential", delay: 1000 },
            removeOnComplete: true,
            removeOnFail: { age: 3600, count: 100 }
        }
    )
    return "queued"
}
