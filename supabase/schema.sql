-- Run this script in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  company text,
  country text not null,
  service text not null,
  budget text,
  timeline text,
  details text not null,
  status text not null default 'new' check (status in ('new','reviewing','qualified','contacted','meeting','proposal','won','lost','spam')),
  source text not null default 'website',
  consent_at timestamptz,
  internal_notes text
);

-- Keep the table private. Public visitors submit through the server API using
-- the service-role key; only authenticated administrators should read/update.
alter table public.enquiries enable row level security;

-- No public SELECT/UPDATE/DELETE policies are intentionally created.
-- Admin dashboard access is provisioned separately after admin auth is configured.
