# IB Past Paper Tracker

Tracks every past paper across eight IB Diploma subjects — which you've done, what you scored, where the marks went, and what to do next. You pick the ones you take when you first sign in, and can change them later in Settings.

**Subjects:** English A: Literature HL · French B SL · Economics HL · Business Management HL · Chemistry HL · Biology HL · Physics SL · Mathematics: Analysis & Approaches SL

The catalogue covers **May 2016 → May 2026** and handles both syllabus eras: Biology, Chemistry and Physics drop from three papers to two at M25, Business Management changes at M24, Economics at M22, English Literature at M21, French B at M20. 625 papers in total.

## Running it

```bash
npm install
npm run dev
```

Without Supabase credentials the app runs in **local mode** — no account, everything in `localStorage`, fully usable offline. Enter any email on the sign-in screen to start.

## Connecting Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. `cp .env.example .env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from Project Settings → API.
3. In the SQL editor, run **in this order**:
   - `supabase/migrations/0001_schema.sql` — tables, sign-up trigger
   - `supabase/migrations/0002_rls.sql` — row level security
   - `supabase/migrations/0003_plans.sql` — the calendar's `plans` table and its policy
   - `supabase/migrations/0004_onboarding.sql` — `profiles.onboarded_at`, and the sign-up trigger stops auto-enrolling
   - `supabase/migrations/0006_grade_colours.sql` — `user_grade_colours`, and retires `attempts.status`
   - `supabase/seed/catalogue.sql` — the 625 papers, subjects, topics, boundaries
4. Restart the dev server — Vite reads `.env.local` only at startup. Sign up; you are asked which subjects you take and what colour each grade should be, and the app is built from those answers.

`0004` and `0006` are not optional once the app is on this version. `getSettings` selects `onboarded_at` and reads `user_grade_colours`, so against a database missing either one every settings read fails; and `attempts.status` is still `not null` until `0006` runs, so every attempt the new client tries to save is rejected.

(`supabase/seed/0005_add_business_biology.sql` is a one-off repair for databases seeded before Business Management and Biology were added to `src/data/ib/`. Running the current `catalogue.sql` covers the same ground.)

## What the coverage grid means

Each square is one past paper, filled with the colour you assigned to the grade that paper earned — chosen per subject during sign-up and editable in Settings. A 5 is good news in one subject and bad news in another, which is why the palette is per subject rather than per account.

The defaults are dark green for a 7, light green for a 6, yellow for 5 and 4, red for 3 down to 1. Grades deliberately share colours: the grid answers "am I where I want to be" at a glance rather than encoding seven distinct values. Give any grade its own colour if you would rather it did.

Two states are not grades. A paper you have logged without a score is neutral grey; a paper you have never opened is a faint outline. Anything flagged for a redo keeps its grade colour and gains a dark red outline.

Attempts used to carry an `attempted` / `marked` / `reviewed` status, and the grid used to encode that instead. It was removed: "marked" stopped meaning anything once a score was the thing being recorded, and "reviewed" was a second checkbox nobody kept honest. `0006` leaves the old column in place with its values intact — the app simply stops reading it — so drop it yourself once you are sure.

Enrolment is the set of `user_subjects` rows, and after `0004` the only things that write it are the sign-up picker and Settings. The seed no longer hands every account every subject on its way through — doing so would put back the subjects a student deliberately left out. It still repairs the case that made the backfill necessary in the first place: an account marked onboarded that holds no enrolment at all, which renders as an empty app with no error. Re-running `catalogue.sql` is still always safe.

If you already have data in local mode, export it first (Settings → Export JSON) and re-import after signing in.

### Regenerating the catalogue

`supabase/seed/catalogue.sql` is generated, never hand-edited:

```bash
node scripts/generate-seed.mjs
```

It imports the same TypeScript modules the app bundles, so the database and the UI cannot drift apart. Edit `src/data/ib/` and re-run.

## How it's put together

```
src/
  data/ib/        Subjects, dated paper sets, sessions, topics, grade boundaries.
                  catalogue.ts expands the rules into every paper that exists.
  repo/           One interface, two adapters — supabaseRepo and mockRepo.
                  index.ts picks by whether VITE_SUPABASE_URL is set.
  lib/stats.ts    Coverage states, subject stats, grade estimates, queue.
  lib/dates.ts    Local calendar days as YYYY-MM-DD, month grids, relative days.
  lib/plans.ts    Plan states and per-day grouping for the calendar.
  components/     coverage/ (the matrix and rail), calendar/, attempts/, ui/, layout/
  routes/         Overview, Coverage, SubjectDetail, Plan, Queue, ExamMode, Settings,
                  Login, Onboarding (the subject picker shown once, on first sign-in)
```

Everything above `src/repo/` is storage-agnostic, which is why the whole UI works before a Supabase project exists.

## Notes on accuracy

**Grade boundaries are estimates.** Real IB boundaries move every session and are only published with results. The defaults in `src/data/ib/boundaries.ts` are typical recent values; every derived grade is labelled `est.` and you can override any row per subject in Settings.

Paper marks, durations and weights follow the published subject guides for each period. Timezone handling assumes May sittings split into TZ1/TZ2 and November is a single sitting, which holds for these subjects.

## Design

Dark by default, with an independently tuned light theme (not an inversion). All colour is OKLCH, defined in `src/styles/tokens.css` and exposed to Tailwind v4 via `@theme inline`.

The coverage matrix is the primary surface, not a set of subject cards with progress rings: untouched papers are faint outlines, worked-through ones are solid, so a subject you've covered reads as a band of colour and a neglected one reads as a ghost. The subject rail is the same object at a smaller zoom.

The plan calendar is the same idea in time rather than in papers. A plan is an intention to sit a paper on a day; it has no status of its own, because completion is derived from whether an attempt exists for that paper — logging a paper anywhere in the app settles its plan, and there is never a second piece of state to reconcile. Each day carries the exam time it has committed to, so an over-loaded week is visible before you live through it. Below `sm` the day cells fall back to subject dots and the agenda underneath carries the words, since a 45px cell cannot hold "CHM P1".

Verified with Playwright at 375 / 768 / 1024 / 1440 in both themes: zero WCAG AA contrast failures, full keyboard operation of the grid (arrow keys, Home/End, skipping papers that don't exist in a given session), no page-level horizontal scroll, and a `prefers-reduced-motion` path for every animation. The calendar takes the same keys — arrows by day and week, Home/End for the ends of a week, PageUp/PageDown by month — and paging past either edge moves to the next month rather than dead-ending.
