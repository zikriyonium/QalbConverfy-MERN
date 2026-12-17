export const getAuthCookieOptions = (environment = process.env) => {
    const sameSite = environment.AUTH_COOKIE_SAME_SITE === "none" ? "none" : "strict"

    return {
        httpOnly: true,
        secure: environment.NODE_ENV === "production" || sameSite === "none",
        sameSite,
        path: "/"
    }
}
