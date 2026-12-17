import jwt from "jsonwebtoken"

const genToken = (userId, sessionVersion) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is required")
    }

    return jwt.sign(
        { userId: userId.toString(), sessionVersion },
        process.env.JWT_SECRET,
        { expiresIn: "1h", algorithm: "HS256" }
    )
}

export default genToken