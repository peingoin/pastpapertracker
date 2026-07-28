-- Row level security. Run after 0001_schema.sql.
--
-- Two rules, applied without exception:
--   Catalogue tables  — any signed-in user may read, nobody may write.
--   User tables       — you may only ever touch rows where user_id = auth.uid().

-- ---------------------------------------------------------------------------
-- Catalogue: read-only
-- ---------------------------------------------------------------------------

alter table public.subjects                 enable row level security;
alter table public.exam_sessions            enable row level security;
alter table public.exam_papers              enable row level security;
alter table public.topics                   enable row level security;
alter table public.default_grade_boundaries enable row level security;

drop policy if exists "catalogue readable" on public.subjects;
create policy "catalogue readable" on public.subjects
  for select to authenticated, anon using (true);

drop policy if exists "catalogue readable" on public.exam_sessions;
create policy "catalogue readable" on public.exam_sessions
  for select to authenticated, anon using (true);

drop policy if exists "catalogue readable" on public.exam_papers;
create policy "catalogue readable" on public.exam_papers
  for select to authenticated, anon using (true);

drop policy if exists "catalogue readable" on public.topics;
create policy "catalogue readable" on public.topics
  for select to authenticated, anon using (true);

drop policy if exists "catalogue readable" on public.default_grade_boundaries;
create policy "catalogue readable" on public.default_grade_boundaries
  for select to authenticated, anon using (true);

-- No insert/update/delete policies exist for the catalogue, so with RLS on,
-- every client write is rejected. Seed it with the service role key.

-- ---------------------------------------------------------------------------
-- User data: owner-only, all four verbs
-- ---------------------------------------------------------------------------

alter table public.profiles              enable row level security;
alter table public.user_subjects         enable row level security;
alter table public.attempts              enable row level security;
alter table public.attempt_topic_losses  enable row level security;
alter table public.user_grade_boundaries enable row level security;

-- profiles keys on id rather than user_id
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "own subjects" on public.user_subjects;
create policy "own subjects" on public.user_subjects
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "own attempts" on public.attempts;
create policy "own attempts" on public.attempts
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Owner check on the row itself AND on the attempt it hangs off, so a crafted
-- attempt_id cannot attach topic losses to somebody else's attempt.
drop policy if exists "own topic losses" on public.attempt_topic_losses;
create policy "own topic losses" on public.attempt_topic_losses
  for all to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.attempts a
      where a.id = attempt_id and a.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.attempts a
      where a.id = attempt_id and a.user_id = auth.uid()
    )
  );

drop policy if exists "own boundaries" on public.user_grade_boundaries;
create policy "own boundaries" on public.user_grade_boundaries
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
