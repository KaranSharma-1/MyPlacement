# Placify - project folder

```
placifyfinalbackend/
  database/   schema.sql, seed.sql, procedures.sql, app_user.sql, usecases.sql, run_all.sql
  backend/    Node.js + Express API (src/, scripts/setup-db.js, .env.example)
  frontend/   React + Vite app (src/, public/, .env.example)
  DEPLOY.md   deployment guide
```

## Set up the database
Double-click `1-setup-database.bat` (one password prompt), or in MySQL Workbench run
`database\schema.sql`, `seed.sql`, `procedures.sql`, `app_user.sql` in that order.
Then run `usecases.sql` for the 6 demo use cases (re-run the setup before demoing again).

Check: `SELECT * FROM placify.v_job_overview;` shows 4 jobs.

## Limited database user (app_user.sql)
The setup also creates `placify_app` (password `Placify_App@123`, change it). It can read/write data and run
the stored procedures but cannot drop or alter tables. Use it in `backend\.env` instead of root:
`DB_USER=placify_app` and `DB_PASSWORD=Placify_App@123`.

## Backend (Node.js + Express + MySQL)
Built in parts. **Part A (done): skeleton + Auth. Part B (done): Jobs API. Part C (done): Applications + profiles API.** **Part D (done): frontend login + register now use the real backend.** **Part E (done): jobs (browse, details, post, open/close) use the real backend.** **Part F (done): applying, My Applications, applicants, Shortlist/Reject and Auto-shortlist use the real backend.** **Part G (done): student and company profiles save to the database.** All features now use the backend. **Part H (done): 68 automated React tests (`npm test` in `frontend/`) and performance work (lazy pages, memoized job card).** **Part I (done): deployment-ready code and the guide in `DEPLOY.md`.** Remaining: Git history, viva notes.

1. Set up the database first (above). `backend\.env` is already filled for the `placify_app` user.
   If you use root instead, set `DB_USER=root` and your password in `backend\.env`.
   No `mysql` command on Windows? Run `cd backend`, `npm install`, `npm run setup-db` instead: it builds the same database using the settings in `backend\.env` (use `DB_USER=root` and your root password in `.env` for this step, then switch back to `placify_app`; also run `database\app_user.sql` in Workbench to create that user).
2. Double-click `2-run-backend.bat` (Mac/Linux: `./2-run-backend.sh`). First run installs packages.
3. Open http://localhost:8080/api/health  ->  `{"status":"UP","database":"connected","users":8,"jobs":4}`

Auth endpoints (Part A):
| Method | URL | Body | Result |
|---|---|---|---|
| POST | /api/auth/register | name, email, password, role, companyName (recruiters) | 201 + token + user |
| POST | /api/auth/login | email, password | 200 + token + user |
| GET  | /api/auth/me | - (header `Authorization: Bearer <token>`) | current user |

Jobs endpoints (Part B) - all need `Authorization: Bearer <token>`:
| Method | URL | Who | What it does |
|---|---|---|---|
| GET | /api/stats | public | open jobs, companies hiring, applications, shortlisted (home page numbers) |
| GET | /api/jobs?status=&type=&search= | anyone logged in | all jobs (reads view `v_job_overview`, runs `sp_close_expired_jobs` first) |
| GET | /api/jobs/:id | anyone logged in | one job |
| GET | /api/jobs/mine | recruiter | jobs of the recruiter's company |
| GET | /api/jobs/recommended | student | jobs ranked by skill match (`sp_recommend_jobs`) |
| POST | /api/jobs | recruiter | post a job (`sp_post_job` + skills, in one transaction) |
| PATCH | /api/jobs/:id/status | recruiter (own company) | open/close a job |
| GET | /api/skills | anyone logged in | all skill names |

Applications + profiles endpoints (Part C) - all need a token:
| Method | URL | Who | What it does |
|---|---|---|---|
| POST | /api/applications  `{jobId}` | student | apply (`sp_apply_to_job`: closed / deadline / duplicate checks) |
| GET | /api/applications/mine | student | my applications with job details |
| GET | /api/applications/received?jobId= | recruiter | applicants to my company's jobs, with student profile |
| PATCH | /api/applications/:id/status  `{status}` | recruiter (own jobs) | Shortlist / Reject (`sp_update_application_status`; trigger logs it) |
| POST | /api/applications/job/:jobId/shortlist  `{minMatch, minCgpa}` | recruiter (own job) | auto-shortlist (`sp_shortlist_candidates`: cursor + transaction) |
| GET | /api/applications/:id/history | student (own) / recruiter | status change log |
| GET, PUT | /api/profile/student | student | read / save profile + skills |
| GET, PUT | /api/profile/company | recruiter | read / save company profile |

Backend layout: `src/config/db.js` (connection pool), `src/middleware/` (JWT check, role check, errors),
`src/controllers/` (the logic), `src/routes/` (URL -> controller), `src/app.js`, `src/server.js`.
Run the backend (`2-run-backend.bat`) AND the frontend (`3-run-frontend.bat`) together. Login/Register and all job pages are real; everything is real except the resume file itself (the PDF stays in the browser; only its file name is saved in the database).
The backend address is in `frontend\.env` (`VITE_API_URL`).

Demo logins (password for all: Placify@123)
- Students: aisha@example.com, rohan@example.com, priya@example.com, devansh@example.com
- Recruiters: recruiter.techcorp@example.com, recruiter.designhub@example.com, recruiter.cloudscale@example.com, recruiter.datametrics@example.com

## Environment files
Copy the example files before running anything:
- `backend/.env.example` to `backend/.env` (set `DB_PASSWORD` and a long random `JWT_SECRET`)
- `frontend/.env.example` to `frontend/.env` (`VITE_API_URL`, default `http://localhost:8080/api`)

Both `.env` files are git-ignored, so never commit real passwords or secrets.
