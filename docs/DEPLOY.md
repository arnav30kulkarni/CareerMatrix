# Deploying Career Matrix

Two **Render** web services, each a Docker container (the same images as `docker-compose.yml`), and **Neon** for Postgres. All free tiers.

```
Browser ──► career-matrix-web (nginx + React app)
              └─ /api/* forwarded over HTTPS ─► career-matrix-api (Express) ──► Neon (Postgres)
```

The browser only talks to the **web** service, so login cookies stay on one site. nginx forwards API calls to the API service's public URL (`API_UPSTREAM`), because free Render services don't share a private network.

> **Do this a day or two before your demo.** Free Render services sleep when idle. The first visit after a quiet spell can take about a minute, and with two services both may need to wake. Open the site a few minutes before presenting.

## Before you start

- Push the latest code to GitHub (`arnav30kulkarni/CareerMatrix`). Run `git status` first and make sure `.env` is **not** listed; it's in `.gitignore`.
- Have Node 22 working in WSL (`source ~/.nvm/nvm.sh`), for the one-time seed in step 2.

## 1. Database: Neon

1. Sign up at neon.tech and create a project (region: Singapore, to match Render below).
2. On the dashboard, open **Connect** and copy **two** connection strings:
   - **Pooled** (host contains `-pooler`): the app uses this one.
   - **Direct** (pooling switched off): migrations and seeding use this one.

Keep both private. They contain the database password.

## 2. Create the tables and load the questions (one time, from WSL)

```bash
cd ~/Projects/career_matrix/server
export DIRECT_DATABASE_URL='<Neon direct URL>'
DATABASE_URL="$DIRECT_DATABASE_URL" npx prisma migrate deploy
DATABASE_URL="$DIRECT_DATABASE_URL" \
ADMIN_EMAIL='you@example.com' ADMIN_PASSWORD='<a NEW strong password, 12+ chars>' \
npx prisma db seed
unset DIRECT_DATABASE_URL
```

You should see `Careers: 14 upserted`, `Question set SET_A/B/C: created` and `Admin ...: created`.
Use a **new** admin password here, not the one from your local `.env`.

## 3. Both services: Render Blueprint

1. Sign up at render.com with GitHub.
2. **New → Blueprint**, pick the `CareerMatrix` repo. Render reads [`render.yaml`](../render.yaml) and creates **two** web services: `career-matrix-api` and `career-matrix-web`.
3. It asks for the API's values marked `sync: false`:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | Neon **pooled** URL |
   | `DIRECT_DATABASE_URL` | Neon **direct** URL |
   | `CLIENT_ORIGIN` | the web service's URL, e.g. `https://career-matrix-web.onrender.com` (fill in after the first deploy if you don't know it yet) |
   | `GEMINI_API_KEY` | your Gemini key |

   `JWT_SECRET` is generated automatically. Don't reuse your local one.
4. When both are live, check the URLs Render actually assigned:
   - `https://<api-service>.onrender.com/api/health` → `{"status":"ok"}`
   - If the API's URL **isn't** `https://career-matrix-api.onrender.com`, open `career-matrix-web` → **Environment**, set `API_UPSTREAM` to the real API URL (no trailing slash), and redeploy the web service.
   - `https://<web-service>.onrender.com/api/health` → `{"status":"ok"}` too (this proves nginx reaches the API).

## 4. Check it works

- Open the **web** URL, sign up, take the assessment, open the dashboard.
- Click **Write my AI report**. If the free Gemini models are busy it may take 10–20 seconds while it falls back to another model.
- Download the PDF.
- Sign up from a second device (a phone on mobile data is ideal). Both should work; this confirms rate limits see each person's own IP.

## Security checklist

- [ ] Secrets are only in Render's environment settings, never in git.
- [ ] New production secrets: Neon password, generated JWT secret, new admin password.
- [ ] Gemini key restricted to the Gemini API in Google AI Studio / Cloud Console, with **no billing** on that project.
- [ ] HTTPS is automatic on Render; `NODE_ENV=production` makes login cookies HTTPS-only.
- [ ] Never share the Neon direct URL.

## Updating later

Push to `main`. Render rebuilds both services automatically, and the API runs any new migrations on start.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| First visit takes ~1 minute | Free Render services waking up; normal |
| Web URL loads, but every action fails / `/api/health` on the web URL errors | `API_UPSTREAM` on the web service is wrong, or the API service is still asleep or failed to deploy |
| "No questionnaire is available" | Step 2 (seed) wasn't run against the Neon database |
| "Too many attempts" for everyone at once | Rate limits are seeing a proxy instead of each student: on the API service, try `TRUST_PROXY` = `4`, redeploy, test again from two devices |
| API deploy fails at `prisma migrate deploy` | `DIRECT_DATABASE_URL` missing or set to the pooled URL |
| AI report says "very busy" | Free Gemini models overloaded; try again in a minute |
