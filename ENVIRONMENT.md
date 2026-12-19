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
- `WEBAUTHN_RP_ID` — the verified frontend domain used as the passkey relying-party ID (for example `zeaipc.in`; must be a registrable domain suffix of the frontend host).
- `WEBAUTHN_ORIGIN` — exact HTTPS origin serving the frontend (for example `https://zeaipc.in`, without a trailing path). Add a separate allowed-origin setting if the deployment uses multiple frontend origins.
- `BACKUP_DIR`
- `BREVO_API_KEY`
- `BREVO_SENDER_EMAIL`
- `BREVO_SENDER_NAME`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`
- `YOUTUBE_TOKEN_ENCRYPTION_KEY`
- `YT_API_KEY_1`
- `YT_API_KEY_2`
- `YT_API_KEY_3`
- `EMAIL_QUEUE_ENABLED=false` on Render Free
- `RAZORPAY_KEY_ID` and provider secrets if payments are enabled
- `SENTRY_DSN` if Sentry is configured

## Frontend

- `NEXT_PUBLIC_API_URL` — backend base URL for Next.js/Vercel. Set it to the Render service origin, without an `/api` path, then redeploy the frontend.
- `VITE_API_URL` for legacy Vite compatibility

Rotate any credential that was ever exposed in a source file or chat. Use
platform secret managers for production values.

The backend removes a legacy unique MongoDB index on `email` at startup and
replaces it with a non-unique index so multiple accounts can share an address.
Email changes remain pending until the new address confirms its OTP. Account
recovery accepts an optional username; if omitted, account choices are returned
only after the email OTP is verified.

Passkey login uses WebAuthn. Set the RP ID and exact frontend origin above on the
backend. Passkeys require HTTPS outside localhost and a browser/device that
supports WebAuthn. The browser handles fingerprint/face/screen-lock checks;
biometric data is never sent to QalbConverfy.

## Google OAuth and YouTube

- Enable YouTube Data API v3 in the same Google Cloud project as the OAuth client.
- Set the OAuth client type to **Web application**.
- Add the Vercel deployment and custom frontend domains to Authorized JavaScript origins.
- Do not add the Render backend URL as a JavaScript origin.
- Add the backend callback from `GOOGLE_REDIRECT_URI` to Authorized redirect URIs.
- `GOOGLE_REDIRECT_URI` must be the exact backend URL
  `https://<render-service>.onrender.com/api/auth/google/callback` in production.
- For local development, use the matching backend callback, for example
  `http://localhost:5000/api/auth/google/callback`, and add
  `http://localhost:3000` as a JavaScript origin.
- Keep `GOOGLE_CLIENT_SECRET`, all YouTube API keys, and
  `YOUTUBE_TOKEN_ENCRYPTION_KEY` only in backend/Render environment settings.
- `YOUTUBE_TOKEN_ENCRYPTION_KEY` must be a base64 encoding of exactly 32 random
  bytes (or a 64-character hexadecimal key). It encrypts stored refresh tokens.
- There is one API to enable: **YouTube Data API v3**. The `YT_API_KEY_*`
  settings are API keys for that same API, not three different APIs.
- `YT_API_KEY_1` is used for video metadata requests; `YT_API_KEY_3` is used
  for channel verification, upload listing, and sync. `YT_API_KEY_2` is reserved
  for a YouTube search feature and is not used by the current implementation,
  so it can stay unset for now.
- Create separate keys for the assigned tasks, restrict each key to YouTube
  Data API v3, and keep them only on the backend. Keys from the same Google
  Cloud project share quota; do not rotate them to evade quota limits.
- OAuth requests only `openid`, `email`, `profile`, and
  `https://www.googleapis.com/auth/youtube.readonly` when connecting YouTube.
- The in-process refresh job runs while the backend is awake. Render Free may
  suspend the service, so scheduled sync is best-effort; metadata still expires
  after 30 days without a successful refresh.
