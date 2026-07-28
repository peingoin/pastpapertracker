-- Calendar planning. Run after 0002_rls.sql.
--
-- A plan is an intention to sit a paper on a given day. It is deliberately
-- separate from an attempt: completion is derived from whether an attempt
-- exists for the same paper, so there is no second status to keep in sync.

create table if not exists public.plans (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  exam_paper_id text not null references public.exam_papers(id) on delete cascade,
  planned_for   date not null,
  note          text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- The same paper twice on one day is always a mistake, not a double session.
  unique (user_id, exam_paper_id, planned_for)
);

create index if not exists plans_user_date_idx
  on public.plans (user_id, planned_for);

drop trigger if exists plans_touch_updated_at on public.plans;
create trigger plans_touch_updated_at
  before update on public.plans
  for each row execute function public.touch_updated_at();

alter table public.plans enable row level security;

drop policy if exists "own plans" on public.plans;
create policy "own plans" on public.plans
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
