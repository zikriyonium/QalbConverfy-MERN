# Render and Vercel deployment

The app is split into a Next.js frontend on Vercel and an Express API on
Render. MongoDB is hosted on MongoDB Atlas and Redis-compatible sessions use
Upstash. On Render Free, transactional email is sent inline by the API; no
separate worker or managed Render Redis service is required.

## 1. Configure Render

1. In Render, create a **Blueprint** from this repository and select `main`.
   Render reads the root `render.yaml` and creates the API service.
   If you already created a Node **Web Service**, open its Settings and use:
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health/ready`
2. Provide these values when prompted:
   - `MONGODB_URL`: the MongoDB Atlas connection string.
   - `REDIS_URL`: the Upstash Redis `rediss://` connection URL.
   - `FRONTEND_ORIGIN`: the exact production Vercel origin, without a trailing
     slash (update it after the first Vercel deploy if needed).
   - `BREVO_API_KEY` and the verified `BREVO_SENDER_EMAIL`.
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
     `CLOUDINARY_API_SECRET`.
3. Render generates `JWT_SECRET` automatically. Keep all credentials in the
   Render environment settings, never in Git.

`EMAIL_QUEUE_ENABLED` is false so Brevo sends happen inside the API request.
Do not enable it unless a separate BullMQ worker is deployed. Render Free
services may sleep while idle; the first request can take time to wake up.

## 2. Configure Vercel

1. Import the same GitHub repository as a new Vercel project.
2. Set **Root Directory** to `frontend` and leave the Next.js build and output
   settings at their defaults.
3. Add `NEXT_PUBLIC_API_URL` to the Production environment, using the Render
   API origin (for example, `https://<api-service>.onrender.com`, with no
   trailing slash). This is a public API URL, not a secret.
4. Deploy the project. Redeploy after changing this variable because Next.js
   embeds it into the frontend build.

After deployment, set `FRONTEND_ORIGIN` in Render to the exact Vercel production
origin and redeploy the API. The Render Blueprint configures secure
cross-site cookies for the default Vercel/Render hostnames.

For the most reliable browser cookie behavior, use custom domains under the
same parent domain, such as `zeaipc.in` for the frontend and
`api.zeaipc.in` for the API. Add the domains in Vercel and Render and configure
their DNS records before switching traffic.

## 3. Verify

- Check `https://<api-service>.onrender.com/health/ready`; both MongoDB and
  Redis should report ready.
- Test sign-in, Socket.IO chat, media upload, and one transactional email on
  the deployed domains.
- Restrict MongoDB Atlas network access to Render's outbound IPs where
  practical, and keep MongoDB and Redis credentials out of frontend settings.

Vercel hosts the frontend only; it does not replace the Render API, MongoDB
Atlas, or Upstash Redis services.
