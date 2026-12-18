const isRole = (...roles) => (req, res, next) => {
    if (!req.currentUserRole || !roles.includes(req.currentUserRole)) {
        return res.status(403).json({ message: "Insufficient permissions" })
    }
    return next()
}

export default isRole
