
-- Independent paid workspaces; preview payments are never live entitlements.
create schema if not exists eurabyte_private;
revoke all on schema eurabyte_private from public;
grant usage on schema eurabyte_private to authenticated;
create table if not exists eurabyte_private.checkout_configuration (
  name text primary key,
  secret_hash text not null check (secret_hash ~ '^[0-9a-f]{64}$')
);
revoke all on eurabyte_private.checkout_configuration from public, anon, authenticated;
alter table eurabyte_private.checkout_configuration enable row level security;

create table public.product_workspaces (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 product_slug text not null references public.products(slug),
 environment text not null check(environment in ('sandbox','live')),
 business_name text not null check(char_length(business_name) between 2 and 80),
 subdomain text not null unique check(subdomain ~ '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$'),
 plan_key text not null check(plan_key='starter_monthly'),
 currency text not null check(currency='EUR'),
 amount_minor integer not null check(amount_minor>0),
 status text not null check(status in ('active','cancelled','past_due','expired')),
 payment_provider text not null check(payment_provider in ('simulator','paypal')),
 payment_state text not null check(payment_state in ('simulated_paid','paid')),
 payment_ref text not null unique,
 period_end timestamptz not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(user_id,product_slug,environment),
 check ((environment='sandbox' and payment_provider='simulator' and payment_state='simulated_paid')
     or (environment='live' and payment_provider='paypal' and payment_state='paid'))
);
create table public.workspace_payments (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.product_workspaces(id) on delete cascade,
 provider text not null check(provider in ('simulator','paypal')),
 payment_ref text not null unique,
 currency text not null,
 amount_minor int not null check(amount_minor>0),
 state text not null check(state in ('simulated_paid','paid')),
 created_at timestamptz not null default now(),
 check((provider='simulator' and state='simulated_paid') or (provider='paypal' and state='paid'))
);
create table public.workspace_records (
 workspace_id uuid not null references public.product_workspaces(id) on delete cascade,
 id uuid not null,
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=131072),
 status text not null check(char_length(status) between 1 and 80),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(workspace_id,id)
);
create index workspace_records_updated on public.workspace_records(workspace_id,updated_at desc);
create index workspace_payments_lookup on public.workspace_payments(workspace_id,created_at desc);
create index product_workspaces_product_slug_idx on public.product_workspaces(product_slug);
alter table public.product_workspaces enable row level security;
alter table public.workspace_payments enable row level security;
alter table public.workspace_records enable row level security;
revoke all on public.product_workspaces,public.workspace_payments,public.workspace_records from public,anon,authenticated;
grant select on public.product_workspaces,public.workspace_payments to authenticated;
grant select,insert,delete on public.workspace_records to authenticated;
grant update(payload,status,updated_at) on public.workspace_records to authenticated;
grant all on public.product_workspaces,public.workspace_payments,public.workspace_records to service_role;
create policy workspace_owner_read on public.product_workspaces for select to authenticated using((select auth.uid())=user_id and coalesce((select auth.jwt())->>'is_anonymous','false')='false');
create policy workspace_payment_owner_read on public.workspace_payments for select to authenticated using(exists(select 1 from public.product_workspaces w where w.id=workspace_id and w.user_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false')='false'));
create policy workspace_record_read on public.workspace_records for select to authenticated using(exists(select 1 from public.product_workspaces w where w.id=workspace_id and w.user_id=(select auth.uid()) and w.status='active' and w.period_end>now() and coalesce((select auth.jwt())->>'is_anonymous','false')='false'));
create policy workspace_record_insert on public.workspace_records for insert to authenticated with check(exists(select 1 from public.product_workspaces w where w.id=workspace_id and w.user_id=(select auth.uid()) and w.status='active' and w.period_end>now() and coalesce((select auth.jwt())->>'is_anonymous','false')='false'));
create policy workspace_record_update on public.workspace_records for update to authenticated using(exists(select 1 from public.product_workspaces w where w.id=workspace_id and w.user_id=(select auth.uid()) and w.status='active' and w.period_end>now() and coalesce((select auth.jwt())->>'is_anonymous','false')='false')) with check(exists(select 1 from public.product_workspaces w where w.id=workspace_id and w.user_id=(select auth.uid()) and w.status='active' and w.period_end>now() and coalesce((select auth.jwt())->>'is_anonymous','false')='false'));
create policy workspace_record_delete on public.workspace_records for delete to authenticated using(exists(select 1 from public.product_workspaces w where w.id=workspace_id and w.user_id=(select auth.uid()) and w.status='active' and w.period_end>now() and coalesce((select auth.jwt())->>'is_anonymous','false')='false'));

-- Caller identity is derived from the authenticated JWT. The preview secret is server-only.
create function eurabyte_private.activate_sandbox(p_product text,p_business text,p_token text)
returns public.product_workspaces
language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); w public.product_workspaces; prefix text; ref text;
begin
 if uid is null or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false' then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_token is null or length(p_token)<>64 or not exists(select 1 from eurabyte_private.checkout_configuration c where c.name='preview_activation' and c.secret_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')) then raise exception 'Sandbox checkout disabled' using errcode='42501'; end if;
 if p_product is null or not exists(select 1 from public.products p where p.slug=p_product) then raise exception 'Unknown product'; end if;
 p_business:=btrim(coalesce(p_business,''));
 if char_length(p_business) not between 2 and 80 then raise exception 'Enter a business or workspace name'; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text || ':' || p_product,0));
 select * into w from public.product_workspaces where user_id=uid and product_slug=p_product and environment='sandbox' for update;
 if found and w.status='active' and w.period_end>now() then return w; end if;
 ref:='SIM-'||replace(gen_random_uuid()::text,'-','');
 if w.id is null then
  prefix:=trim(both '-' from left(regexp_replace(lower(p_business),'[^a-z0-9]+','-','g'),20));
  if prefix='' then prefix:='workspace'; end if;
  insert into public.product_workspaces(user_id,product_slug,environment,business_name,subdomain,plan_key,currency,amount_minor,status,payment_provider,payment_state,payment_ref,period_end)
   values(uid,p_product,'sandbox',p_business,prefix||'-'||p_product||'-'||left(replace(gen_random_uuid()::text,'-',''),16),'starter_monthly','EUR',4900,'active','simulator','simulated_paid',ref,now()+interval '1 month') returning * into w;
 else
  update public.product_workspaces set status='active',payment_ref=ref,period_end=now()+interval '1 month',updated_at=now() where id=w.id returning * into w;
 end if;
 insert into public.workspace_payments(workspace_id,provider,payment_ref,currency,amount_minor,state) values(w.id,'simulator',ref,'EUR',4900,'simulated_paid');
 return w;
end $$;
revoke all on function eurabyte_private.activate_sandbox(text,text,text) from public,anon,authenticated;
grant execute on function eurabyte_private.activate_sandbox(text,text,text) to authenticated;
create function public.activate_sandbox_workspace(p_product text,p_business text,p_token text) returns public.product_workspaces language sql security invoker set search_path='' as $$ select eurabyte_private.activate_sandbox(p_product,p_business,p_token) $$;
revoke all on function public.activate_sandbox_workspace(text,text,text) from public,anon,authenticated;
grant execute on function public.activate_sandbox_workspace(text,text,text) to authenticated;

create function eurabyte_private.cancel_sandbox(p_workspace uuid,p_token text)
returns public.product_workspaces language plpgsql security definer set search_path='' as $$
declare w public.product_workspaces; uid uuid:=auth.uid();
begin
 if uid is null or coalesce(auth.jwt()->>'is_anonymous','false')<>'false' then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_token is null or length(p_token)<>64 or not exists(select 1 from eurabyte_private.checkout_configuration c where c.name='preview_activation' and c.secret_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')) then raise exception 'Sandbox checkout disabled' using errcode='42501'; end if;
 update public.product_workspaces set status='cancelled',updated_at=now() where user_id=uid and id=p_workspace and environment='sandbox' returning * into w;
 if not found then raise exception 'Workspace not found' using errcode='42501'; end if;
 return w;
end $$;
revoke all on function eurabyte_private.cancel_sandbox(uuid,text) from public,anon,authenticated;
grant execute on function eurabyte_private.cancel_sandbox(uuid,text) to authenticated;
create function public.cancel_sandbox_workspace(p_workspace uuid,p_token text) returns public.product_workspaces language sql security invoker set search_path='' as $$ select eurabyte_private.cancel_sandbox(p_workspace,p_token) $$;
revoke all on function public.cancel_sandbox_workspace(uuid,text) from public,anon,authenticated;
grant execute on function public.cancel_sandbox_workspace(uuid,text) to authenticated;
