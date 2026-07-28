-- IB Past Paper Tracker — schema
-- Run this first, then 0002_rls.sql, then seed/catalogue.sql.

-- ---------------------------------------------------------------------------
-- Catalogue: reference data describing every past paper that exists.
-- Publicly readable, never written by clients. Generated from src/data/ib
-- by scripts/generate-seed.mjs so the app bundle and the database cannot drift.
-- ---------------------------------------------------------------------------

create table if not exists public.subjects (
  id          text primary key,
  code        text not null,
  name        text not null,
  level       text not null check (level in ('SL', 'HL')),
  "group"     int  not null,
  sort_order  int  not null
);

create table if not exists public.exam_sessions (
  id       text primary key,                       -- 'M19'
  year     int  not null,
  month    text not null check (month in ('May', 'Nov')),
  ordinal  int  not null,                          -- sorts chronologically
  label    text not null
);

create table if not exists public.exam_papers (
  id               text primary key,               -- 'physics-sl|M19|P2|TZ1'
  subject_id       text not null references public.subjects(id) on delete cascade,
  session_id       text not null references public.exam_sessions(id) on delete cascade,
  paper_code       text not null,                  -- P1 / P2 / P3 / HLE
  paper_name       text not null,
  timezone         text check (timezone in ('TZ1', 'TZ2')),
  max_marks        int  not null check (max_marks > 0),
  duration_minutes int  not null check (duration_minutes >= 0)
);

create index if not exists exam_papers_subject_session_idx
  on public.exam_papers (subject_id, session_id);

create table if not exists public.topics (
  id         text primary key,                     -- 'physics-sl:D'
  subject_id text not null references public.subjects(id) on delete cascade,
  code       text not null,
  name       text not null
);

create table if not exists public.default_grade_boundaries (
  subject_id text    not null references public.subjects(id) on delete cascade,
  grade      int     not null check (grade between 1 and 7),
  lower_pct  numeric not null check (lower_pct between 0 and 100),
  primary key (subject_id, grade)
);

-- ---------------------------------------------------------------------------
-- User data. Every table carries user_id and is locked down in 0002_rls.sql.
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  theme        text not null default 'dark' check (theme in ('dark', 'light')),
  created_at   timestamptz not null default now()
);

create table if not exists public.user_subjects (
  user_id      uuid not null references auth.users(id) on delete cascade,
  subject_id   text not null references public.subjects(id) on delete cascade,
  target_grade int  not null default 7 check (target_grade between 1 and 7),
  primary key (user_id, subject_id)
);

create table if not exists public.attempts (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  exam_paper_id     text not null references public.exam_papers(id) on delete cascade,
  attempted_on      date not null,
  raw_score         int  check (raw_score >= 0),
  max_marks         int  not null check (max_marks > 0),
  duration_seconds  int  check (duration_seconds >= 0),
  was_timed         boolean not null default false,
  completed_in_time boolean,
  status            text not null check (status in ('attempted', 'marked', 'reviewed')),
  notes             text not null default '',
  flagged_for_redo  boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- An unmarked attempt has no score; a marked one cannot beat the paper.
  constraint score_within_max check (raw_score is null or raw_score <= max_marks)
);

create index if not exists attempts_user_paper_idx
  on public.attempts (user_id, exam_paper_id);
create index if not exists attempts_user_date_idx
  on public.attempts (user_id, attempted_on desc);

create table if not exists public.attempt_topic_losses (
  id         uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  topic_id   text not null references public.topics(id) on delete cascade,
  marks_lost int  not null check (marks_lost > 0),
  unique (attempt_id, topic_id)
);

create index if not exists attempt_topic_losses_user_idx
  on public.attempt_topic_losses (user_id);

create table if not exists public.user_grade_boundaries (
  user_id    uuid    not null references auth.users(id) on delete cascade,
  subject_id text    not null references public.subjects(id) on delete cascade,
  grade      int     not null check (grade between 1 and 7),
  lower_pct  numeric not null check (lower_pct between 0 and 100),
  primary key (user_id, subject_id, grade)
);

-- ---------------------------------------------------------------------------
-- On sign-up: create the profile and enrol the six subjects, so a new account
-- lands on a populated coverage grid rather than an empty one.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(coalesce(new.email, ''), '@', 1))
  on conflict (id) do nothing;

  insert into public.user_subjects (user_id, subject_id)
  select new.id, s.id from public.subjects s
  on conflict (user_id, subject_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at honest even if a client forgets to send it.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists attempts_touch_updated_at on public.attempts;
create trigger attempts_touch_updated_at
  before update on public.attempts
  for each row execute function public.touch_updated_at();
