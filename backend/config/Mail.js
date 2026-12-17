const sendMail = async (to, otp) => {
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
            to: [{ email: to }],
            subject: "Reset Your Password",
            htmlContent: `<p>Your OTP for password reset is <b>${otp}</b>. It expires in 5 minutes.</p>`
        })
    })

    if (!response.ok) {
        throw new Error(`Brevo request failed with status ${response.status}`)
    }
}

export default sendMail