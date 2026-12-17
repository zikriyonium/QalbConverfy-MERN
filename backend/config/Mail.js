const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
})[character])

export const buildBrevoMessage = ({ type, email, otp, name }) => {
    if (type === "password-reset-otp") {
        return {
            to: [{ email }],
            subject: "Reset your QalbConverfy password",
            htmlContent: `<p>Your password reset code is <strong>${escapeHtml(otp)}</strong>.</p><p>It expires in 5 minutes. If you did not request this, you can ignore this email.</p>`
        }
    }

    if (type === "email-verification-otp") {
        return {
            to: [{ email }],
            subject: "Confirm your QalbConverfy account",
            htmlContent: `<p>Your account confirmation code is <strong>${escapeHtml(otp)}</strong>.</p><p>It expires in 5 minutes. If you did not create this account, you can ignore this email.</p>`
        }
    }

    if (type === "welcome") {
        return {
            to: [{ email }],
            subject: "Welcome to QalbConverfy",
            htmlContent: `<p>Hi ${escapeHtml(name)},</p><p>Welcome to QalbConverfy — Dil Se Judo. Your account is ready to use.</p><p>Share moments, discover stories, and stay close to your community.</p>`
        }
    }

    throw new Error("Unsupported email type")
}

export const sendEmail = async ({ type, email, otp, name }) => {
    const { BREVO_API_KEY, BREVO_SENDER_EMAIL, BREVO_SENDER_NAME } = process.env
    if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL) {
        throw new Error("Brevo email settings are missing")
    }

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            "accept": "application/json",
            "api-key": BREVO_API_KEY,
            "content-type": "application/json"
        },
        body: JSON.stringify({
            sender: {
                email: BREVO_SENDER_EMAIL,
                name: BREVO_SENDER_NAME || "QalbConverfy"
            },
            ...buildBrevoMessage({ type, email, otp, name })
        })
    })

    if (!response.ok) {
        throw new Error(`Brevo request failed with status ${response.status}`)
    }
}

const sendMail = (to, otp) => sendEmail({
    type: "password-reset-otp",
    email: to,
    otp
})

export default sendMail
