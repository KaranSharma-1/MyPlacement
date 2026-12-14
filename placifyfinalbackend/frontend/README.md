# Placify — College Placement Portal

Placify is a web app where students find and apply for jobs and recruiters post openings and review applicants, instead of using shared spreadsheets and WhatsApp forwards.

It is a multi-stage university project (FEE-II). This folder is the **frontend**. It talks to the Node.js + Express + MySQL backend in `../backend` through `src/services/api.js`. The backend address is set in `.env` (`VITE_API_URL`).

## Features

**Students**
- Dashboard with application stats and recommended jobs
- Profile with validation and a live profile-strength meter
- Browse jobs with search and type filter (kept in the URL), and a details page per job
- Apply to jobs and track each application's status (Applied, Shortlisted, Rejected)

**Recruiters**
- Dashboard with active jobs, applicants and shortlist rate
- Company profile
- Post jobs (with live preview) and manage them
- Review applicants and shortlist or reject them. A recruiter sees only their own company's jobs.

**General**
- Light and dark theme, responsive layout (sidebar becomes a top bar on phones)
- Protected routes by role, with redirect back to the page you wanted after login

## Tech stack

React 19, Vite, React Router, Redux Toolkit, Context API, plain CSS. No UI or form libraries.

## Getting started

```bash
cd frontend
npm install
npm run dev      # start the dev server
npm run build    # production build
npm test         # run the automated tests
npm run lint     # check the code
```

### Trying it out

- Start the database and the backend first (see the main README), then log in with a demo account (password `Placify@123`), for example `aisha@example.com` (student) or `recruiter.techcorp@example.com` (recruiter). Or register a new account.
- To see the error state, stop the backend and reload a page: you get "Cannot reach the server" with a Retry button.

## Testing

Tests use Vitest + React Testing Library (a fake browser, no real server needed). Run `npm test`.

| Test file | What it checks |
|---|---|
| `utils/utils.test.js` | validators, dates, stipend formatting, skill matching, recruiter helpers |
| `services/api.test.js` | every API call: method, URL, JSON body, token header, error messages, "server unreachable" |
| `store/jobsSlice.test.js` | Redux state after each action (loading, success, failure) |
| `components/components.test.jsx` | route protection, the loading gate, the job card |
| `pages/public/Login.test.jsx` | login validation, success, wrong password, wrong role |
| `pages/student/StudentDashboard.test.jsx`, `pages/recruiter/RecruiterDashboard.test.jsx` | dashboard numbers, lists, tabs, empty states |
| `pages/student/BrowseJobs.test.jsx` | open jobs only, search and filter, apply success and failure |

## Performance

- **Lazy-loaded pages** (`React.lazy` + `Suspense` in `App.jsx`): a page's code downloads only when it is first opened. The first-load script went from 361 kB to 289 kB (108 kB to 94 kB gzipped).
- **`React.memo` on `JobCard`**: typing in the search box or applying to one job no longer re-renders every card. A test counts the renders to prove it.
- **`useMemo` / `useCallback`** in Browse Jobs and the student dashboard: filtered lists and the Apply handler are recalculated only when their inputs change.

## How the state is organised

| State | Where | Why |
|---|---|---|
| Jobs and applications (loaded from the backend) | Redux Toolkit (`src/store`) | Shared by many pages, changed by several actions |
| Logged-in user and token, theme, student profile, company profile | Context API (`src/context`) | Simple values read in many places |
| Form fields, loading and error flags | `useState` inside each page | Only that page needs them |

Every server call goes through `src/services/api.js` (one `request()` function adds the login token and turns failures into readable messages). Pages use `async/await` with `try/catch/finally` and show a loader or an error message with a Retry button.

## Project structure

```
src/
├── components/   Navbar, Sidebar, ProtectedRoute, FormInput, Loader, ErrorMessage
├── context/      Auth, Theme, StudentProfile, Company
├── layouts/      DashboardLayout (sidebar + page)
├── pages/        public/, student/, recruiter/
├── services/     api.js (calls to the backend)
├── store/        store.js, jobsSlice.js
└── utils/        validators, dates, storage, profile, recruiter, text helpers
```

## Planned

Admin role.