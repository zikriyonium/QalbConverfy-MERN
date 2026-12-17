const nextApiUrl = typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : undefined
const viteApiUrl = import.meta.env?.VITE_API_URL

export const serverUrl = nextApiUrl || viteApiUrl || "http://localhost:5000"
