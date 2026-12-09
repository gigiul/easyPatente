-- Functional preference, independent of analytics consent and tutorial completion.
-- Existing accounts keep their languages and onboarding eligibility unchanged.
alter table public.profiles
  add column onboarding_language_confirmed boolean not null default false;
comment on column public.profiles.onboarding_language_confirmed is
  'The account explicitly chose its primary/support languages before its first tutorial.';
-- Existing SELECT/UPDATE policies restrict the row to auth.uid(). Keep all
-- privileged profile columns server-owned; only grant this additional preference.
grant update (onboarding_language_confirmed) on public.profiles to authenticated;
