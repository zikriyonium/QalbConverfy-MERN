import "dotenv/config"
import { spawn } from "node:child_process"
import { mkdir } from "node:fs/promises"
import { basename } from "node:path"

const uri = process.env.MONGODB_URL
if (!uri) {
    console.error(JSON.stringify({ level: "error", event: "backup-failed", error: "MONGODB_URL is missing" }))
    process.exitCode = 1
} else {
    const directory = process.env.BACKUP_DIR || "./backups"
    await mkdir(directory, { recursive: true })
    const archive = `${directory}/${basename(process.cwd())}-${new Date().toISOString().replace(/[:.]/g, "-")}.archive`
    const child = spawn("mongodump", ["--uri", uri, "--archive=" + archive, "--gzip"], { stdio: "inherit" })
    child.on("exit", (code) => {
        if (code !== 0) {
            console.error(JSON.stringify({ level: "error", event: "backup-failed", exitCode: code }))
            process.exitCode = code || 1
            return
        }
        console.log(JSON.stringify({ level: "info", event: "backup-complete", archiveCreated: true }))
    })
}
