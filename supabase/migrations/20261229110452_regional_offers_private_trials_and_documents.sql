create schema if not exists eb_internal;
revoke all on schema eb_internal from public,anon,authenticated;
create table public.eb_offers(
 sku text not null, tier text not null, currency text not null, monthly integer not null check(monthly>0),
 annual integer generated always as (round(monthly::numeric*9.6)::integer) stored,
 primary key(sku,currency));
alter table public.eb_offers enable row level security;
revoke all on public.eb_offers from public,anon,authenticated;
grant select on public.eb_offers to anon,authenticated;
create policy visible on public.eb_offers for select to anon,authenticated using(true);
insert into public.eb_offers(sku,tier,currency,monthly)
select p.product_slug,case i.amount_minor when 50000 then 'Basic' when 149900 then 'Standard' when 299900 then 'Advanced' end,p.currency,p.amount_minor from public.product_prices p join public.product_prices i using(product_slug) where i.currency='INR' and i.active and p.active;
insert into public.eb_offers(sku,tier,currency,monthly)
select b.sku,b.tier,p.currency,case when p.currency='INR' then b.india else round(p.monthly::numeric*b.usd/9/scale)*scale end
from public.eb_offers p cross join (values ('business','Business',599900,79),('suite','Complete suite',999900,129)) b(sku,tier,india,usd) cross join lateral (select case when p.currency in ('JPY','KRW') then 1 else 100 end scale) s where p.sku='billingflow';
create table public.eb_requests(
 user_id uuid default auth.uid() references auth.users on delete cascade,sku text,currency text,term text check(term in ('monthly','annual')),created_at timestamptz default now(),primary key(user_id,sku,currency,term),foreign key(sku,currency) references public.eb_offers);
create table public.eb_profiles(user_id uuid primary key default auth.uid() references auth.users on delete cascade, settings jsonb not null check(jsonb_typeof(settings)='object' and octet_length(settings::text)<48000));
create table public.eb_trials(user_id uuid default auth.uid() references auth.users on delete cascade,slug text references public.products(slug),business text not null check(length(trim(business)) between 2 and 80),primary key(user_id,slug));
create table public.eb_documents(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade,created_at timestamptz default now(),workspace_id uuid not null references public.product_workspaces(id),content jsonb not null check(jsonb_typeof(content)='object' and octet_length(content::text)<300000));
create table public.eb_links(token uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,document_id uuid not null references public.eb_documents on delete cascade,expires timestamptz not null,download boolean not null default false);
do $$ declare t text;begin
foreach t in array array['eb_requests','eb_profiles','eb_trials','eb_documents','eb_links'] loop
execute format('alter table public.%I enable row level security',t);
execute format('revoke all on public.%I from public,anon,authenticated',t);
execute format('grant select on public.%I to authenticated',t);
execute format('create policy own on public.%I for all to authenticated using (user_id=(select auth.uid()) and (select auth.jwt()->>''is_anonymous'')=''false'') with check (user_id=(select auth.uid()) and (select auth.jwt()->>''is_anonymous'')=''false'')',t);
end loop;end $$;
grant insert(sku,currency,term) on public.eb_requests to authenticated;
grant insert(user_id,settings),update(user_id,settings) on public.eb_profiles to authenticated;
grant insert(slug,business) on public.eb_trials to authenticated;
grant insert(workspace_id,content) on public.eb_documents to authenticated;
grant insert(document_id,expires,download),delete on public.eb_links to authenticated;
create policy valid_workspace on public.eb_documents as restrictive for insert to authenticated with check(exists(select 1 from public.product_workspaces w where w.id=workspace_id and w.user_id=auth.uid() and w.status='active' and w.period_end>now()));
create policy valid_document on public.eb_links as restrictive for insert to authenticated with check(expires>now() and expires<=now()+interval '31 days' and exists(select 1 from public.eb_documents d where d.id=document_id and d.user_id=auth.uid()));
create function eb_internal.open_document(k uuid) returns jsonb language sql security definer stable set search_path='' as $$
 select jsonb_build_object('content',d.content,'download',l.download,'expires',l.expires) from public.eb_links l join public.eb_documents d on d.id=l.document_id and l.user_id=d.user_id where l.token=k and l.expires>now()
$$;
grant usage on schema eb_internal to anon,authenticated;
revoke all on function eb_internal.open_document(uuid) from public;
grant execute on function eb_internal.open_document(uuid) to anon,authenticated;
create function public.eb_open_document(k uuid) returns jsonb language sql security invoker stable set search_path='' as $$ select eb_internal.open_document(k) $$;
revoke all on function public.eb_open_document(uuid) from public;
grant execute on function public.eb_open_document(uuid) to anon,authenticated;
do $$ declare c record;begin
for c in select conname,pg_get_expr(conbin,conrelid) expr from pg_constraint where conrelid='public.product_workspaces'::regclass and conname in ('product_workspaces_environment_check','product_workspaces_check','product_workspaces_payment_state_check','product_workspaces_payment_provider_check','product_workspaces_amount_minor_check','product_workspaces_plan_key_check') loop
execute format('alter table public.product_workspaces drop constraint %I, add constraint %I check ((environment<>''trial'' and (%s)) or (environment=''trial'' and payment_state=''free'' and payment_provider=''none'' and plan_key=''trial_14'' and amount_minor=0 and payment_ref like ''trial:%%'' and period_end=created_at+interval ''336 hours''))',c.conname,c.conname,c.expr);
end loop;end $$;
create function eb_internal.start_trial() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is distinct from new.user_id or not exists(select 1 from auth.users where id=new.user_id and email_confirmed_at is not null and not is_anonymous) or not exists(select 1 from public.eb_offers where sku=new.slug and currency='INR') or exists(select 1 from public.product_workspaces where user_id=new.user_id and product_slug=new.slug and environment='live') then raise exception 'Trial unavailable';end if;
 insert into public.product_workspaces(user_id,product_slug,environment,business_name,subdomain,plan_key,currency,amount_minor,status,payment_provider,payment_state,payment_ref,period_end)
 values(new.user_id,new.slug,'trial',trim(new.business),'trial-'||replace(gen_random_uuid()::text,'-',''),'trial_14','INR',0,'active','none','free','trial:'||gen_random_uuid(),now()+interval '336 hours');
 return new;
end $$;
revoke all on function eb_internal.start_trial() from public,anon,authenticated;
create trigger start_trial after insert on public.eb_trials for each row execute function eb_internal.start_trial();
create function eb_internal.copy_trial() returns trigger language plpgsql security definer set search_path='' as $$
begin
insert into public.workspace_records(workspace_id,id,payload,status,created_at,updated_at)
select new.id,r.id,r.payload,r.status,r.created_at,r.updated_at from public.workspace_records r join public.product_workspaces w on w.id=r.workspace_id where w.environment='trial' and w.user_id=new.user_id and w.product_slug=new.product_slug;
update public.product_workspaces set status='expired' where environment='trial' and user_id=new.user_id and product_slug=new.product_slug;
return new;
end $$;
revoke all on function eb_internal.copy_trial() from public,anon,authenticated;
create trigger import_trial after insert on public.product_workspaces for each row when(new.environment='live' and new.payment_state='paid') execute function eb_internal.copy_trial();