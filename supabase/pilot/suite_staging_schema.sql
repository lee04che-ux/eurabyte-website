-- Staging-only schema draft. Review and migrate using an isolated test database.
-- No browser grants. A server route verifies Supabase Auth and entitlement before
-- account-scoped reads and revision-checked writes using the server-only role.
begin;
create table public.suite_entitlements (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 plan text not null check (plan in ('starter','growth','pro')),
 status text not null check (status in ('pilot','active','expired','cancelled')),
 modules text[] not null,
 expires_at timestamptz not null,
 updated_at timestamptz not null default now(),
 check (cardinality(modules) between 1 and 17),
 check (modules <@ array['orderflow','quoteflow','payflow','procureflow','leadflow','followflow','reviewflow','retainflow','connectflow','chatflow','bookflow','stockflow','insightflow','teamflow','webcare','socialflow','voiceflow']::text[]),
 check ((plan='starter' and cardinality(modules)<=1) or (plan='growth' and cardinality(modules)<=3) or plan='pro')
);
create table public.suite_records (
 owner_id uuid not null references auth.users(id) on delete cascade,
 module text not null check (module in ('orderflow','quoteflow','payflow','procureflow','leadflow','followflow','reviewflow','retainflow','connectflow','chatflow','bookflow','stockflow','insightflow','teamflow','webcare','socialflow','voiceflow')),
 records jsonb not null default '[]' check (jsonb_typeof(records)='array' and jsonb_array_length(records)<=200 and pg_column_size(records)<=800000),
 revision integer not null check(revision>0),
 updated_at timestamptz not null default now(),
 primary key(owner_id,module)
);
alter table public.suite_entitlements enable row level security;
alter table public.suite_records enable row level security;
revoke all on public.suite_entitlements,public.suite_records from public,anon,authenticated;
grant select,insert,update,delete on public.suite_entitlements,public.suite_records to service_role;
commit;
