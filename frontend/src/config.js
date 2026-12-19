const nextApiUrl = typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : undefined
const viteApiUrl = import.meta.env?.VITE_API_URL
const localHostname = typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? window.location.hostname
    : "localhost"
const defaultApiUrl = `http://${localHostname}:5000`

export const normalizeApiUrl = (value) => (
    typeof value === "string"
        ? value.trim().replace(/\/api\/?$/i, "").replace(/\/+$/, "")
        : ""
)

export const serverUrl = normalizeApiUrl(nextApiUrl || viteApiUrl || defaultApiUrl)
