-- Grade colours, and the retirement of attempt status. Run after
-- 0004_onboarding.sql.
--
-- The coverage grid used to encode how far through a paper you were —
-- attempted, marked, reviewed. It now encodes how well it went: each square is
-- filled with the colour the student assigned to the grade that paper earned.
-- "Marked" stopped carrying information the moment a score was the thing being
-- recorded, and "reviewed" was a second checkbox nobody kept honest.

-- ---------------------------------------------------------------------------
-- Grade colours: sparse, per subject
-- ---------------------------------------------------------------------------

-- Only grades that differ from the app's defaults get a row. A subject with no
-- rows renders with the default palette, which is what lets the onboarding
-- colour step be skipped entirely.
create table if not exists public.user_grade_colours (
  user_id    uuid not null references auth.users(id) on delete cascade,
  subject_id text not null references public.subjects(id) on delete cascade,
  grade      int  not null check (grade between 1 and 7),
  -- Six-digit hex, lowercase or upper. Constrained because this value is
  -- interpolated straight into a style attribute on render.
  hex        text not null check (hex ~ '^#[0-9a-fA-F]{6}$'),
  primary key (user_id, subject_id, grade)
);

alter table public.user_grade_colours enable row level security;

drop policy if exists "own grade colours" on public.user_grade_colours;
create policy "own grade colours" on public.user_grade_colours
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- attempts.status: retired, not dropped
-- ---------------------------------------------------------------------------

-- The app no longer reads or writes this column. It is left in place with its
-- data intact — the check constraint and NOT NULL have to go, or every insert
-- from the new client fails, but the existing attempted/marked/reviewed values
-- stay readable. Drop the column yourself once you are sure you want them gone.
alter table public.attempts
  alter column status drop not null;

alter table public.attempts
  drop constraint if exists attempts_status_check;
