export const sendServerError = (res, error, context) => {
    const errorName = error instanceof Error ? error.name : "UnknownError"
    console.error(`[${context}] ${errorName}`)
    return res.status(500).json({ message: "An unexpected error occurred" })
}
