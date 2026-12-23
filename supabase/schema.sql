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

alter table public.users enable row level security;
alter table public.categories enable row level security;
alter table public.projects enable row level security;
alter table public.vendors enable row level security;
alter table public.quotes enable row level security;

-- The application backend uses the Supabase service_role key through REST.
-- Grant explicit table access because tables created in SQL Editor may not
-- inherit the default Data API grants in every project configuration.
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.users,
  public.categories,
  public.projects,
  public.vendors,
  public.quotes
to service_role;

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
grant execute on function public.approve_quote(text, text) to service_role;
grant execute on function public.cancel_approval(text, text) to service_role;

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
    'image/png'
  ]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
