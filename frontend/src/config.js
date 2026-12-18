const nextApiUrl = typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : undefined
const viteApiUrl = import.meta.env?.VITE_API_URL

export const normalizeApiUrl = (value) => (
    typeof value === "string"
        ? value.trim().replace(/\/api\/?$/i, "").replace(/\/+$/, "")
        : ""
)

export const serverUrl = normalizeApiUrl(nextApiUrl || viteApiUrl || "http://localhost:5000")
