import mongoSanitize from "express-mongo-sanitize"

export const sanitizeRequest = (req, _res, next) => {
    if (req.body) {
        mongoSanitize.sanitize(req.body)
    }
    if (req.params) {
        mongoSanitize.sanitize(req.params)
    }

    const query = mongoSanitize.sanitize({ ...req.query })
    Object.defineProperty(req, "query", {
        configurable: true,
        enumerable: true,
        value: query,
        writable: true
    })
    return next()
}
