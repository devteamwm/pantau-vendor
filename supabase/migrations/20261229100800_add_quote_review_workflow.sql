create table if not exists public.quote_review_states (
  "quoteId" text primary key references public.quotes(id) on delete cascade,
  "projectId" text not null,
  "categoryId" text not null,
  "onReview" boolean not null default false,
  revised boolean not null default false,
  "updatedAt" timestamptz not null default now()
);

create table if not exists public.quote_reviews (
  id text primary key,
  "quoteId" text not null references public.quotes(id) on delete cascade,
  aspect text not null,
  note text not null,
  "createdAt" timestamptz not null default now(),
  "createdBy" text not null
);
create index if not exists quote_reviews_quote_id_idx
  on public.quote_reviews ("quoteId");

create table if not exists public.review_activity (
  id text primary key,
  title text not null,
  at timestamptz not null default now(),
  actor text not null,
  "projectId" text not null,
  "categoryId" text not null,
  "quoteId" text references public.quotes(id) on delete set null,
  kind text not null
    check (kind in ('quote_reviewed', 'quote_revised', 'approval_cancelled'))
);
create index if not exists review_activity_at_idx
  on public.review_activity (at desc);

alter table public.quote_review_states enable row level security;
alter table public.quote_reviews enable row level security;
alter table public.review_activity enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.quote_review_states,
  public.quote_reviews,
  public.review_activity
to service_role;

create or replace function public.submit_quote_review(
  p_quote_id text,
  p_review_id text,
  p_aspect text,
  p_note text,
  p_created_by text,
  p_activity_id text,
  p_title text,
  p_actor text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_project_id text;
  target_category_id text;
begin
  select q."projectId", q."categoryId"
    into target_project_id, target_category_id
    from public.quotes q
    where q.id = p_quote_id
      and q."archivedAt" is null
      and q."vendorArchivedAt" is null;

  if not found then
    raise exception 'Penawaran tidak ditemukan atau berada di arsip.';
  end if;

  insert into public.quote_reviews (id, "quoteId", aspect, note, "createdBy")
  values (p_review_id, p_quote_id, p_aspect, p_note, p_created_by);

  insert into public.quote_review_states
    ("quoteId", "projectId", "categoryId", "onReview", revised, "updatedAt")
  values (p_quote_id, target_project_id, target_category_id, true, false, now())
  on conflict ("quoteId") do update
    set "projectId" = excluded."projectId",
        "categoryId" = excluded."categoryId",
        "onReview" = true,
        revised = false,
        "updatedAt" = now();

  insert into public.review_activity
    (id, title, actor, "projectId", "categoryId", "quoteId", kind)
  values
    (p_activity_id, p_title, p_actor, target_project_id, target_category_id, p_quote_id, 'quote_reviewed');
end;
$$;

create or replace function public.mark_quote_revised(
  p_quote_id text,
  p_activity_id text,
  p_title text,
  p_actor text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_project_id text;
  target_category_id text;
  has_active_review boolean;
begin
  select q."projectId", q."categoryId"
    into target_project_id, target_category_id
    from public.quotes q
    where q.id = p_quote_id
      and q."archivedAt" is null
      and q."vendorArchivedAt" is null;

  if not found then
    raise exception 'Penawaran tidak ditemukan atau berada di arsip.';
  end if;

  update public.quote_review_states
     set revised = true, "updatedAt" = now()
   where "quoteId" = p_quote_id and "onReview" = true;
  has_active_review := found;

  if has_active_review then
    insert into public.review_activity
      (id, title, actor, "projectId", "categoryId", "quoteId", kind)
    values
      (p_activity_id, p_title, p_actor, target_project_id, target_category_id, p_quote_id, 'quote_revised');
  end if;
end;
$$;

create or replace function public.reset_review_package(
  p_quote_ids text[],
  p_project_id text,
  p_category_id text,
  p_activity_id text,
  p_title text,
  p_actor text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  matching_quote_count integer;
begin
  select count(*)
    into matching_quote_count
    from public.quotes q
   where q.id = any(p_quote_ids)
     and q."projectId" = p_project_id
     and q."categoryId" = p_category_id;

  if matching_quote_count = 0 then
    raise exception 'Paket penawaran tidak ditemukan.';
  end if;

  update public.quote_review_states
     set "onReview" = false, revised = false, "updatedAt" = now()
   where "quoteId" = any(p_quote_ids)
     and "projectId" = p_project_id
     and "categoryId" = p_category_id;

  insert into public.review_activity
    (id, title, actor, "projectId", "categoryId", kind)
  values
    (p_activity_id, p_title, p_actor, p_project_id, p_category_id, 'approval_cancelled');
end;
$$;

revoke all on function public.submit_quote_review(text, text, text, text, text, text, text, text)
  from public, anon, authenticated;
revoke all on function public.mark_quote_revised(text, text, text, text)
  from public, anon, authenticated;
revoke all on function public.reset_review_package(text[], text, text, text, text, text)
  from public, anon, authenticated;

grant execute on function public.submit_quote_review(text, text, text, text, text, text, text, text)
  to service_role;
grant execute on function public.mark_quote_revised(text, text, text, text)
  to service_role;
grant execute on function public.reset_review_package(text[], text, text, text, text, text)
  to service_role;

notify pgrst, 'reload schema';
