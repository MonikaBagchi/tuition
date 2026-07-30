# Tuition Organizer

A web app for running CBSE/ICSE (and future boards/grades) tuition classes: weekly schedule, students and the
subjects they've enrolled in, attendance, per-student fees and payments, a Google Drive-linked materials
repository, and a WhatsApp share-message preparer.

Built with React + Vite + TypeScript + Tailwind, backed by Supabase (Postgres + Auth). It's designed to be used
from your phone and laptop, and to scale as you add class 11/12, other boards, more students, a Monday slot, or
international time slots — none of that requires code changes, just new data.

## One-time setup

### 1. Create a free Supabase project
1. Go to [supabase.com](https://supabase.com) and sign up / log in.
2. Create a new project (pick any name/region/password — you won't need the DB password day-to-day).
3. Once it's provisioned, open the **SQL Editor**, paste the entire contents of `supabase/schema.sql` from this
   repo, and run it. This creates all the tables and security rules.
4. Go to **Authentication → Users** and add yourself as a user (email + password) — this is your tutor login.
5. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key.

### 2. Configure the app
```bash
cp .env.example .env
```
Paste your Project URL and anon key into `.env`:
```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```
`.env` is gitignored — these values are safe to keep locally, and you'll set the same two values as environment
variables on Vercel when you deploy.

### 3. Run it locally
```bash
npm install
npm run dev
```
Open the printed localhost URL and log in with the user you created in Supabase.

## Deploying so you can use it from your phone

1. Push this repo to GitHub (`gh repo create` or via github.com).
2. Go to [vercel.com](https://vercel.com), sign up/log in, and import the GitHub repo.
3. In the Vercel project's **Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with the
   same values as your `.env`.
4. Deploy. Vercel gives you a URL you can open from any phone or laptop — bookmark it or add it to your home
   screen.

Any time you push to the repo's main branch afterwards, Vercel redeploys automatically.

## How the app maps to how you actually work

- **Schedule** — a weekly view built from `batches` + `batch_schedule_slots` in the database, not hardcoded days
  or hours. Today Tue–Fri 4–8 PM is just what's in the data; adding a Monday slot, a new grade/board, or an
  evening slot in another timezone for an international student is just adding a row from the Batches page —
  no code changes.
- **Students** — one record per student with grade/board as free-text fields (autocompletes from what you've
  already used), so class 11/12 or new boards don't require anything special.
- **Batches** — a batch is a recurring class group (e.g. "Class 10 ICSE Biology"). It holds the subject, the
  Zoom/Meet link, its weekly time slot(s), and its roster.
- **Enrollments** — the link between a student and a batch; this is where each student's fee amount and cycle
  live, so different students can pay different amounts today, and you can standardize later without a schema
  change.
- **Attendance** — pick a batch and a date, mark each enrolled student present/absent/late/cancelled.
- **Fees** — shows expected vs. collected for the month (or any period you type in), lets you log a payment,
  and flags who's still pending.
- **Materials** — each entry is a Google Drive link plus subject/grade/board/topic/type metadata, so Drive stays
  the actual file store and this app stays the searchable index.
- **Share** — pick materials and a batch (or a custom set of students), generate a WhatsApp message with the
  Drive links, copy it to paste into your WhatsApp broadcast list (or open a direct chat if you picked exactly
  one student with a WhatsApp number saved), and log that it was sent.

## Project structure
```
src/
  lib/        supabase client, auth context, shared types, date helpers
  hooks/      data-fetching hooks for students/batches/enrollments/materials
  components/ shared UI primitives (Button, Input, Modal, ...), layout/nav, route guard
  pages/      one file per page, matching the nav
supabase/
  schema.sql  paste into the Supabase SQL Editor once, per project
```

## Possible future phases
- Real WhatsApp Business API automation instead of copy/paste broadcast prep (needs business verification and a
  paid API plan).
- A second tutor account (the schema's `tutor_id` + RLS scoping already supports this without redesign).
- Parent/student-facing read-only views.
