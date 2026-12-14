# Deploying Placify (production)

```
Visitor's browser ──> Frontend (Vercel)  ──> Backend API (Render)  ──> MySQL database (cloud)
                      React build files      Node + Express           tables, procedures, triggers
```

Three pieces, three places. Do them in this order: **database, backend, frontend** (then one setting goes back to the backend).

> Free-tier rules change often. The button names below may look a little different, but the idea of each step stays the same.

---

## 0. Read this first: free MySQL hosting is the hard part

Placify's database uses stored procedures, functions, triggers and a view (the DBMS project), so it needs **real MySQL**, not just something "MySQL-compatible".

| Option | Verdict |
|---|---|
| Aiven free MySQL | **Closed.** New free MySQL services cannot be created since 6 Nov 2026 ([Aiven notice](https://aiven.io/docs/products/mysql/howto/mysql-free-tier-migration-options)). Its paid Developer plan still exists. |
| PlanetScale | No longer has a free plan. |
| TiDB, CockroachDB and similar | MySQL-*compatible*, but stored procedures and triggers are not fully supported. Not suitable. |
| **FreeDB** (freedb.tech) | Free plan: MySQL 8.0, 100 MB, remote access, TLS. Free databases are **deleted 30 days after creation**, so create yours shortly before the evaluation. Their page does not say whether procedures/triggers are allowed, so **we test it in step 1**. |
| A paid host (about $5/month, e.g. FreeDB Pro or Aiven Developer) | The safe fallback if the free one refuses procedures/triggers. |
| Your own laptop | Not "production", but a fine backup for the viva (see the bottom of this file). |

## 1. Database

1. Create a MySQL database on your chosen host. Note the five values it gives you: **host, port, database name, username, password**.
2. On your laptop, open `backend/.env` and temporarily put those values in (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`). If the host says connections must be encrypted/TLS, also set `DB_SSL=true`.
3. Build the database from your laptop:
   ```
   cd backend
   npm install
   npm run setup-db
   ```
   It runs `schema.sql`, `seed.sql` and `procedures.sql` against the cloud database and ends with `Done. The database ... is ready (8 users, 4 jobs).`
   - If it says the account is **not allowed to create stored procedures/functions/triggers**, this host cannot run Placify. Use the paid fallback.
   - `npm run reset-db` wipes everything in that database and builds it again.
4. **Put your local `.env` values back** (local MySQL) so you don't mix them up.

## 2. Put the code on GitHub (Render and Vercel deploy from it)

```
git init
git add .
git commit -m "Placify: full-stack project"
git branch -M main
git remote add origin https://github.com/<your-username>/placify.git
git push -u origin main
```

`.gitignore` already keeps `node_modules`, `dist` and **`backend/.env`** (your passwords) out of GitHub. Check on github.com that `backend/.env` is **not** there.

(Your commit history is graded, so the Git part comes next and will plan a proper history with all four members. Use the commands above only if you need a quick deployment test.)

## 3. Backend on Render

1. render.com > **New > Web Service** > connect the GitHub repo.
2. Settings:

   | Setting | Value |
   |---|---|
   | Root Directory | `backend` |
   | Build Command | `npm install` |
   | Start Command | `npm start` |
   | Instance type | Free |

3. **Environment variables** (Render dashboard, not a file):

   | Name | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DB_HOST` | from your database host |
   | `DB_PORT` | from your database host (usually `3306`) |
   | `DB_NAME` | from your database host |
   | `DB_USER` | from your database host |
   | `DB_PASSWORD` | from your database host |
   | `DB_SSL` | `true` if the host needs encryption, otherwise leave out |
   | `JWT_SECRET` | a long random text. Make one with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `FRONTEND_URL` | for now `http://localhost:5173`; you change it in step 5 |

4. Deploy. When it finishes, open `https://<your-service>.onrender.com/api/health`. You should see `{"status":"UP","database":"connected","users":8,"jobs":4}`.
   - The server refuses to start in production with a missing or sample `JWT_SECRET` (this is on purpose).

## 4. Frontend on Vercel

1. vercel.com > **Add New > Project** > import the same GitHub repo.
2. Settings:

   | Setting | Value |
   |---|---|
   | Root Directory | `frontend` |
   | Framework | Vite (detected automatically) |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |

3. **Environment variable:** `VITE_API_URL` = `https://<your-service>.onrender.com/api` (keep the `/api` at the end, no trailing slash after it).
   Vite puts this value into the build, so **after changing it you must redeploy**.
4. Deploy. `frontend/vercel.json` makes page refreshes and direct links (like `/student/dashboard`) work.
   (Netlify instead? Base directory `frontend`, build `npm run build`, publish `frontend/dist`. `public/_redirects` does the same job as `vercel.json`.)

## 5. Connect them (CORS)

The backend only answers websites it knows. Go back to Render > Environment and set
`FRONTEND_URL` = `https://<your-project>.vercel.app` (no slash at the end). Several sites can be listed with commas. Save; Render restarts the service.

## 6. Check it works

- [ ] `/api/health` shows `UP`
- [ ] The home page shows real numbers (open jobs, companies)
- [ ] Log in as `aisha@example.com` / `Placify@123` (Student)
- [ ] Log in as `recruiter.techcorp@example.com` / `Placify@123` (Recruiter)
- [ ] Register a new account
- [ ] Recruiter: post a job, then close it
- [ ] Student: apply to a job; recruiter: shortlist the applicant
- [ ] Refresh the browser on `/student/dashboard` (no 404)
- [ ] Open it on your phone

## Environment configuration (for the viva)

The same code runs everywhere; only the settings differ, and **secrets never live in the code**.

| Where | File / place | Holds |
|---|---|---|
| Backend, your laptop | `backend/.env` (not on GitHub) | database login, token secret |
| Backend, template | `backend/.env.example` (on GitHub) | the list of settings, with no real secrets |
| Backend, production | Render dashboard | the production values |
| Frontend, your laptop | `frontend/.env` | `VITE_API_URL=http://localhost:8080/api` |
| Frontend, production | Vercel dashboard | `VITE_API_URL=https://...onrender.com/api` |

Production extras in the backend: `helmet` security headers, login/register rate limiting (20 tries per 15 minutes per IP, setting `AUTH_RATE_LIMIT`), a CORS allow-list (`FRONTEND_URL`), and a refusal to start with a weak `JWT_SECRET`.

## Troubleshooting

| Problem | Fix |
|---|---|
| Browser console says "blocked by CORS policy" | `FRONTEND_URL` on Render doesn't exactly match the site's address (no trailing slash, `https`). Fix it and let Render restart. |
| Site says "built without the backend address" | `VITE_API_URL` wasn't set on Vercel. Add it, then **redeploy**. |
| Site says "Cannot reach the server" | The backend is asleep or down. Open `/api/health` and wait. |
| `/api/health` shows `DOWN` with `ER_ACCESS_DENIED_ERROR` | Wrong `DB_USER` / `DB_PASSWORD`. |
| `DOWN` with `ENOTFOUND` or `ETIMEDOUT` | Wrong `DB_HOST` / `DB_PORT`, or the host doesn't allow outside connections. |
| `DOWN` with an SSL / secure connection message | Set `DB_SSL=true` (or, if the host's certificate is the problem, also `DB_SSL_VERIFY=false`). |
| `ER_NO_SUCH_TABLE` | `npm run setup-db` was not run against this database. |
| "Too many attempts" (429) | The login rate limit. Wait 15 minutes, or raise `AUTH_RATE_LIMIT`. |
| Render log says "JWT_SECRET must be a long random text" | Set a 24+ character `JWT_SECRET`. |
| 404 when refreshing a page on Vercel | Check that `frontend/vercel.json` is in the repo and the Root Directory is `frontend`. |

## Demo-day tips

- Free Render services **go to sleep when nobody uses them**; the first request after that can take around a minute. Open the site and `/api/health` about 5 minutes before you present.
- A free FreeDB database is deleted after 30 days. Create it close to the evaluation date, and keep the `database/*.sql` files so you can rebuild it with `npm run setup-db`.
- **Plan B:** the whole project also runs on your laptop (`1-setup-database`, `2-run-backend`, `3-run-frontend`, or `cd backend && npm run setup-db` if the `mysql` command isn't found). Keep it working, in case the venue's internet doesn't.
