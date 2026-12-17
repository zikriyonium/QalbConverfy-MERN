import { rm } from "node:fs/promises"

export const validateBody = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
        if (req.file) {
            return rm(req.file.path, { force: true }).then(() =>
                res.status(400).json({ message: "Invalid request data" })
            ).catch(next)
        }
        return res.status(400).json({ message: "Invalid request data" })
    }

    req.body = result.data
    return next()
}

export const validateParams = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.params)
    if (!result.success) {
        return res.status(400).json({ message: "Invalid request parameters" })
    }

    return next()
}

export const validateQuery = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.query)
    if (!result.success) {
        return res.status(400).json({ message: "Invalid request query" })
    }

    req.validatedQuery = result.data
    return next()
}
