-- Subject selection at sign-up. Run after 0003_plans.sql.
--
-- Until now the sign-up trigger enrolled every new account in all eight
-- subjects and left it to the student to switch off the ones they don't take.
-- That reads as "here is everything" rather than "here is yours", and a student
-- who never opened Settings had six subjects of noise in the grid forever.
-- Enrolment is now the result of an explicit choice made on first sign-in.

alter table public.profiles
  add column if not exists onboarded_at timestamptz;

-- Everyone who already has an account has already been enrolled by the old
-- trigger and has presumably tidied their subjects by hand. Stamping them
-- as done keeps the picker from ambushing them mid-year.
update public.profiles
  set onboarded_at = now()
  where onboarded_at is null;

-- The profile is still created on sign-up; the enrolment is not. onboarded_at
-- stays null, which is what the app reads to decide whether to show the picker.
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

  return new;
end;
$$;
