create table if not exists public.users (
  email text primary key,
  name text not null default '',
  role text not null default 'requester' check (role in ('requester', 'approver')),
  active boolean not null default true
);

create table if not exists public.categories (
  id text primary key,
  name text not null,
  "createdAt" timestamptz not null default now()
);
create unique index if not exists categories_name_lower_unique on public.categories (lower(name));

create table if not exists public.projects (
  id text primary key,
  name text not null,
  "comparisonSheetUrl" text not null default '',
  "createdAt" timestamptz not null default now(),
  "createdBy" text not null default '',
  "archivedAt" timestamptz,
  "archivedBy" text
);

create table if not exists public.vendors (
  id text primary key,
  name text not null,
  "categoryId" text not null,
  pic text not null default '',
  description text not null default '',
  "chatContact" text not null default '',
  "createdAt" timestamptz not null default now(),
  "createdBy" text not null default ''
);
create index if not exists vendors_category_id_idx on public.vendors ("categoryId");

create table if not exists public.quotes (
  id text primary key,
  "projectId" text not null,
  "vendorId" text not null,
  "categoryId" text not null,
  amount numeric,
  status text not null default 'submitted'
    check (status in ('waiting', 'submitted', 'negotiating', 'approved', 'rejected')),
  notes text not null default '',
  "originalQuoteUrl" text not null default '',
  "approvedAt" timestamptz,
  "approvedBy" text,
  "archivedAt" timestamptz,
  "archivedBy" text,
  "createdAt" timestamptz not null default now(),
  "createdBy" text not null default '',
  "vendorArchivedAt" timestamptz,
  "vendorArchivedBy" text
);
create index if not exists quotes_project_category_idx on public.quotes ("projectId", "categoryId");
create index if not exists quotes_vendor_id_idx on public.quotes ("vendorId");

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
create index if not exists quote_reviews_quote_id_idx on public.quote_reviews ("quoteId");

create table if not exists public.review_activity (
  id text primary key,
  title text not null,
  at timestamptz not null default now(),
  actor text not null,
  "projectId" text not null,
  "categoryId" text not null,
  "quoteId" text references public.quotes(id) on delete set null,
  kind text not null check (kind in ('quote_reviewed', 'quote_revised', 'approval_cancelled'))
);
create index if not exists review_activity_at_idx on public.review_activity (at desc);

create table if not exists public.vendor_comments (
  id text primary key,
  "vendorId" text not null references public.vendors(id) on delete cascade,
  assessment smallint not null check (assessment between 1 and 5),
  "text" text not null,
  images text[] not null default '{}',
  documents jsonb not null default '[]'::jsonb,
  "createdAt" timestamptz not null default now(),
  "createdBy" text not null
);
create index if not exists vendor_comments_vendor_created_idx
  on public.vendor_comments ("vendorId", "createdAt" desc);

alter table public.users enable row level security;
alter table public.categories enable row level security;
alter table public.projects enable row level security;
alter table public.vendors enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_review_states enable row level security;
alter table public.quote_reviews enable row level security;
alter table public.review_activity enable row level security;
alter table public.vendor_comments enable row level security;

-- The application backend uses the Supabase service_role key through REST.
-- Grant explicit table access because tables created in SQL Editor may not
-- inherit the default Data API grants in every project configuration.
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.users,
  public.categories,
  public.projects,
  public.vendors,
  public.quotes,
  public.quote_review_states,
  public.quote_reviews,
  public.review_activity,
  public.vendor_comments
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

create or replace function public.approve_quote(p_quote_id text, p_approved_by text)
returns table ("projectId" text, "categoryId" text, "approvedAt" timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_project_id text;
  target_category_id text;
  approval_time timestamptz := now();
begin
  select q."projectId", q."categoryId"
    into target_project_id, target_category_id
    from public.quotes q
    where q.id = p_quote_id and q."archivedAt" is null and q."vendorArchivedAt" is null;

  if not found then
    return;
  end if;

  update public.quotes q
     set status = case when q.id = p_quote_id then 'approved' else 'rejected' end,
         "approvedAt" = case when q.id = p_quote_id then approval_time else null end,
         "approvedBy" = case when q.id = p_quote_id then p_approved_by else null end
   where q."projectId" = target_project_id
     and q."categoryId" = target_category_id
     and q."archivedAt" is null
     and q."vendorArchivedAt" is null;

  return query select target_project_id, target_category_id, approval_time;
end;
$$;

create or replace function public.cancel_approval(p_project_id text, p_category_id text)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.quotes q
     set status = 'submitted', "approvedAt" = null, "approvedBy" = null
   where q."projectId" = p_project_id
     and q."categoryId" = p_category_id
     and q."archivedAt" is null
     and q."vendorArchivedAt" is null
     and q.status in ('approved', 'rejected');
$$;

revoke all on function public.approve_quote(text, text) from public, anon, authenticated;
revoke all on function public.cancel_approval(text, text) from public, anon, authenticated;
revoke all on function public.submit_quote_review(text, text, text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.mark_quote_revised(text, text, text, text) from public, anon, authenticated;
revoke all on function public.reset_review_package(text[], text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.approve_quote(text, text) to service_role;
grant execute on function public.cancel_approval(text, text) to service_role;
grant execute on function public.submit_quote_review(text, text, text, text, text, text, text, text) to service_role;
grant execute on function public.mark_quote_revised(text, text, text, text) to service_role;
grant execute on function public.reset_review_package(text[], text, text, text, text, text) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'vendor-files',
  'vendor-files',
  false,
  3145728,
  array[
    'application/pdf',
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
