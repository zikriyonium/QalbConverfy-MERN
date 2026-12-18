# QalbConverfy

**Dil Se Judo** is a MERN social platform from ZEAIPC, founded by Arman Ansari.

- Frontend: Next.js App Router on Vercel
- API: Express/MongoDB on Render
- Cache and sessions: Upstash Redis
- Media: Cloudinary
- Email: Brevo
- Brand: Zikriyonium Technology

## Development

```bash
cd backend
npm ci
npm start

cd ../frontend
npm ci
npm run dev
npm run build
```

Required backend configuration is listed in `ENVIRONMENT.md`. Never commit
`.env`, API keys, database passwords, or generated JWT secrets.

## Quality

```bash
cd backend && npm test && npm audit --audit-level=high
cd frontend && npm run build && npm audit --audit-level=high
```

Deployment instructions are in [DEPLOYMENT.md](DEPLOYMENT.md). API routes are
summarized in [API.md](API.md).
