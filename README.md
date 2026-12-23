# Jobly (ResuMatch)

[![CI](https://github.com/Umarfaaruk/ResuMatch/actions/workflows/ci.yml/badge.svg)](https://github.com/Umarfaaruk/ResuMatch/actions/workflows/ci.yml)

ATS-ready resumes and smart job matches for Indian freshers. Upload a resume,
let AI parse and rewrite it ATS-safe, get ranked job matches, track every
application, and see which skills to learn next. Runs entirely on free tiers.

**Live app:** https://jobly-pearl.vercel.app

**Try it without an account:** https://jobly-pearl.vercel.app/demo opens the
whole app on sample data.

![Jobly dashboard with sample data](docs/dashboard.png)

## Features

- **Resume**: upload a PDF or DOCX, or build one from scratch. AI structures it
  and rewrites it; download a formatted PDF or copy the plain ATS text.
- **ATS score**: a 0–100 readiness score with the top fixes, computed locally.
- **Jobs and internships**: a live feed from Adzuna India, Jobicy, Arbeitnow and
  Remotive, with search, category, city and level filters and direct apply links.
- **Matching**: every job is scored in plain TypeScript, with no AI cost (60%
  skill overlap, 25% role similarity, 15% experience level).
- **AI tools per job**: a cover letter, or your resume tailored to the listing.
- **Application tracker**: saved → applied → interview → rejected, with notes.
- **Interview prep and resources**: personalised questions, skill gaps mapped to
  free courses, fresher salary ranges and guides.
- **Support and admin**: users report issues in the app; admins reply at `/admin`.

## Demo mode

`/demo` sets a cookie and opens the dashboard with an invented resume, invented
companies and prepared AI answers. The matching, ATS score, tracker, resume
builder and PDF export are the real code. A visitor's changes are kept in their
own session cookies, so the demo needs no database, login or API key. File
upload and live job feeds need an account.

To see it locally with no setup at all: `npm install && npm run dev`, then open
http://localhost:3000/demo.

## Stack

| Area | Technology |
| --- | --- |
| App | Next.js 15 (App Router), React 19, TypeScript |
| UI | Tailwind CSS, Radix UI primitives |
| Data, auth, files | Supabase (Postgres with row-level security, Auth, Storage) |
| AI | Groq, OpenAI-compatible API, `openai/gpt-oss-20b` by default |
| Documents | pdf-parse and mammoth to read, jsPDF to export |
| Quality | ESLint, Vitest, GitHub Actions |

---

## 1. Supabase setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query** and run these two files, in order:
   - [`0001_init.sql`](supabase/migrations/0001_init.sql): all tables, RLS
     policies, the profile trigger, the private `resumes` storage bucket, and
     18 sample jobs.
   - [`0002_issues.sql`](supabase/migrations/0002_issues.sql): the support
     issues table behind "Report an issue" and `/admin`.
3. **Authentication → Providers → Google**: enable it and paste your Google
   OAuth **Client ID** and **Client Secret** (from Google Cloud Console).
4. In **Google Cloud Console → Credentials → your OAuth client**, add the
   authorized redirect URI:
   `https://YOUR-PROJECT-ref.supabase.co/auth/v1/callback`
5. **Authentication → URL Configuration**: set the Site URL to your deployed
   URL (e.g. `https://your-app.vercel.app`) and add
   `http://localhost:3000/**` plus `https://your-app.vercel.app/**` to the
   redirect allow-list.
6. Grab your keys from **Project Settings → API**.

## 2. Environment variables

Copy `.env.example` to `.env.local` and fill in:

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → **service_role** (secret — NOT the anon key; needed for the live jobs sync and the admin panel) |
| `GROQ_API_KEY` | https://console.groq.com/keys |
| `GROQ_MODEL` | optional, defaults to `openai/gpt-oss-20b` |
| `ADZUNA_APP_ID` / `ADZUNA_APP_KEY` | optional — free keys from https://developer.adzuna.com for real Indian listings with direct apply links (the other three feeds need no key) |
| `CRON_SECRET` | optional — lets an external scheduler call `POST /api/jobs/sync` (header `x-cron-secret`) |
| `ADMIN_EMAILS` | optional: comma-separated emails that can open `/admin`; defaults to the project owner |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally |

### Live jobs feed

While anyone is on **Browse Jobs** or **Internships**, the app calls
`POST /api/jobs/sync` once a minute. The server fetches new listings, with a
cooldown per provider to stay inside free quotas (Adzuna every 30 minutes, the
others every 5 to 10), and skips ones it already has. Sample jobs are removed
once real data exists, and listings older than 14 days are purged. Jobs a user
has saved or applied to are always kept. To refresh without an
open browser, point any free cron service at
`POST /api/jobs/sync?force=1` with the `x-cron-secret` header.

## 3. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no output |
| `npm test` | Unit tests (Vitest) |
| `npm run build` | Production build |

All four run in CI on every pull request.

---

## 4. Deploy to Vercel (free Hobby tier)

1. Push this repo to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and **import the repository**.
   Framework preset: **Next.js** (auto-detected). No build settings to change.
3. Under **Environment Variables**, add every variable below for the
   **Production** (and Preview) environments:

   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADZUNA_APP_ID` / `ADZUNA_APP_KEY` (optional, for Indian listings)
   - `GROQ_API_KEY`
   - `GROQ_MODEL` → `openai/gpt-oss-20b`
   - `ADMIN_EMAILS`, `CRON_SECRET` (optional)
   - `NEXT_PUBLIC_SITE_URL` → your Vercel URL, e.g. `https://your-app.vercel.app`

4. Click **Deploy**.
5. After the first deploy, copy the real Vercel URL and:
   - Update `NEXT_PUBLIC_SITE_URL` in Vercel to that URL and redeploy.
   - In **Supabase → Authentication → URL Configuration**, set the Site URL and
     add `https://your-app.vercel.app/**` to the redirect allow-list.
   - Google OAuth keeps using the Supabase callback URL, so no change there.

## Project structure

```
app/
  (app)/                # authenticated routes (shared AppShell layout)
    dashboard/          # resume status, matches feed, skill gaps, mini tracker
    jobs/               # browse/search all jobs with filters
    resume/             # original vs ATS-optimized + PDF download (+ /build)
    applications/       # kanban board with notes
    interview/          # AI interview prep
    internships/        # intern and trainee listings
    resources/          # skills to learn, salary data, guides
    admin/              # users + support issues (admins only)
  api/jobs/sync/        # Node route: pull live listings, purge stale ones
  api/resume/parse/     # Node route: download → extract → Groq → save
  demo/                 # starts demo mode
  auth/callback/        # OAuth / email confirmation handler
  actions/              # server actions (applications, AI, resume, issues, admin)
  login/                # email/password + Google
components/             # AppShell, JobCard, JobsExplorer, ResumeUploader, kanban, ui/*
lib/                    # supabase clients, matching, jobs sync, groq, PDF, queries
  demo/                 # sample data and cookie-backed state for /demo
supabase/migrations/    # 0001_init.sql, 0002_issues.sql
tests/                  # unit tests
```
