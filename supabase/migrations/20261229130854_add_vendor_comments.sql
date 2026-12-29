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

alter table public.vendor_comments enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.vendor_comments to service_role;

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

notify pgrst, 'reload schema';
