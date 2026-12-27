-- Only after suite_staging_schema.sql, in isolated staging. Never apply blindly to production.
begin;
create table public.suite_deliveries (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 modules text[] not null check (cardinality(modules) between 1 and 17),
 kind text not null check(kind in ('app','renewal')),
 filename text not null check((kind='app' and filename ~ '^EURABYTE_[A-Za-z0-9_-]{1,80}\.zip$') or (kind='renewal' and filename='license.json')),
 enabled boolean not null default false,
 valid_until timestamptz not null,
 created_at timestamptz not null default now()
);
create index suite_deliveries_owner_idx on public.suite_deliveries(owner_id,created_at desc);
alter table public.suite_deliveries enable row level security;
revoke all on public.suite_deliveries from public,anon,authenticated;
grant select,insert,update,delete on public.suite_deliveries to service_role;
-- Set up private bucket via Dashboard or Storage API, max 3 MB. No client policies.
-- Bucket: eurabyte-customer-deliveries. Check existing storage policies do not grant public/client access.
commit;
