# Deploying Career Matrix

Frontend on **Vercel**, API on **Render** (Docker), database on **Neon** (Postgres). All three have free tiers.

```
Browser ──► Vercel (React app)
              └─ /api/* is forwarded to ─► Render (Express API) ──► Neon (Postgres)
```

The browser only ever talks to the Vercel URL, so login cookies work without any cross-site setup.

> **Do this a day or two before your demo.** A free Render service sleeps after a period of no traffic, and the first request after that can take about a minute while it wakes. Open the site a few minutes before presenting.

## Before you start

- Push the latest code to GitHub (`arnav30kulkarni/CareerMatrix`). Run `git status` first and make sure `.env` is **not** listed; it's in `.gitignore`.
- Have Node 22 working in WSL (`source ~/.nvm/nvm.sh`), for the one-time seed in step 2.

## 1. Database: Neon

1. Sign up at neon.tech and create a project (pick a region near your users, e.g. Singapore).
2. On the dashboard, open **Connect** and copy **two** connection strings:
   - **Pooled** (host contains `-pooler`): the app uses this one.
   - **Direct** (pooling switched off): migrations and seeding use this one.

Keep both private. They contain the database password.

## 2. Create the tables and load the questions (one time, from WSL)

```bash
cd ~/Projects/career_matrix/server
DIRECT_DATABASE_URL='<Neon direct URL>' DATABASE_URL='<Neon direct URL>' npx prisma migrate deploy
DIRECT_DATABASE_URL='<Neon direct URL>' DATABASE_URL='<Neon direct URL>' \
ADMIN_EMAIL='you@example.com' ADMIN_PASSWORD='<a NEW strong password, 12+ chars>' \
npx prisma db seed
```

You should see `Careers: 14 upserted`, `Question set SET_A/B/C: created` and `Admin ...: created`.
Use a **new** admin password here, not the one from your local `.env`.

## 3. API: Render

1. Sign up at render.com with GitHub.
2. **New → Blueprint**, pick the `CareerMatrix` repo. Render reads `render.yaml` from the repo root.
3. It asks for the values marked `sync: false`:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | Neon **pooled** URL |
   | `DIRECT_DATABASE_URL` | Neon **direct** URL |
   | `CLIENT_ORIGIN` | your Vercel URL (you can fill this after step 4, e.g. `https://career-matrix.vercel.app`) |
   | `GEMINI_API_KEY` | your Gemini key |

   `JWT_SECRET` is generated automatically. Don't reuse your local one.
4. Wait for the deploy, then open `https://career-matrix-api.onrender.com/api/health`. It should return `{"status":"ok"}`.
   - If Render gave the service a different URL (the name was taken), update the `destination` in `client/vercel.json` to match, and push.

## 4. Frontend: Vercel

1. Sign up at vercel.com with GitHub and **Add New → Project**, pick the `CareerMatrix` repo.
2. Set **Root Directory** to `client`. Vercel reads `client/vercel.json` (Vite, `npm run build`, output `dist`).
3. No environment variables are needed: the frontend holds no secrets.
4. Deploy, then copy your URL (e.g. `https://career-matrix.vercel.app`) into Render's `CLIENT_ORIGIN` if you haven't yet.

## 5. Check it works

- Open the Vercel URL, sign up, take the assessment, open the dashboard.
- Click **Write my AI report**. If the free Gemini models are busy it may take 10–20 seconds while it falls back to another model.
- Download the PDF.
- Sign up from a second device (or phone on mobile data). Both should work; this confirms rate limits see each person's own IP.

## Security checklist

- [ ] Secrets are only in Render's environment settings, never in git or in Vercel.
- [ ] New production secrets: Neon password, generated JWT secret, new admin password.
- [ ] Gemini key restricted to the Gemini API in Google AI Studio / Cloud Console, with **no billing** on that project.
- [ ] HTTPS is automatic on Vercel and Render; `NODE_ENV=production` makes login cookies HTTPS-only.
- [ ] Never share the Neon direct URL or paste it into the frontend.

## Updating later

Push to `main`. Render and Vercel both redeploy automatically, and Render runs any new migrations on start.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Site loads but every action says it can't reach the server | Render is asleep (wait ~1 min) or the `destination` URL in `client/vercel.json` is wrong |
| "No questionnaire is available" | Step 2 (seed) wasn't run against the Neon database |
| Can log in on one device only / "Too many attempts" for everyone | Proxy hops: try `TRUST_PROXY` = `3` in Render, redeploy, test again |
| Render deploy fails at `prisma migrate deploy` | `DIRECT_DATABASE_URL` missing or set to the pooled URL |
| AI report says "very busy" | Free Gemini models overloaded; try again in a minute |
