# Environment configuration

Secrets must come from platform environment settings or a local `.env` file.
Never commit `.env` or print secret values.

## Backend

- `PORT`
- `NODE_ENV`
- `FRONTEND_ORIGIN`
- `AUTH_COOKIE_SAME_SITE`
- `MONGODB_URL`
- `REDIS_URL`
- `JWT_SECRET`
- `BREVO_API_KEY`
- `BREVO_SENDER_EMAIL`
- `BREVO_SENDER_NAME`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `EMAIL_QUEUE_ENABLED=false` on Render Free
- `RAZORPAY_KEY_ID` and provider secrets if payments are enabled
- `SENTRY_DSN` if Sentry is configured

## Frontend

- `NEXT_PUBLIC_API_URL`
- `VITE_API_URL` for legacy Vite compatibility

Rotate any credential that was ever exposed in a source file or chat. Use
platform secret managers for production values.
