const LOCAL_FRONTEND_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

export const getFrontendOrigins = ({
    configuredOrigins = process.env.FRONTEND_ORIGIN,
    production = process.env.NODE_ENV === "production" || Boolean(process.env.RENDER)
} = {}) => {
    const origins = new Set(
        (configuredOrigins || "")
            .split(",")
            .map((origin) => origin.trim())
            .filter(Boolean)
    )

    if (!production) {
        LOCAL_FRONTEND_ORIGINS.forEach((origin) => origins.add(origin))
    }

    return [...origins]
}
