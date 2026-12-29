alter table public.projects
  add column if not exists "finishedAt" timestamptz,
  add column if not exists "finishedBy" text;

notify pgrst, 'reload schema';
