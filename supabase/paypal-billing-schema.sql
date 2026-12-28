-- Additive service-only billing storage; do not activate live checkout until tested.
begin;
create table if not exists public.paypal_plan_registry (
 environment text not null check(environment in ('sandbox','live')),
 product_slug text not null references public.products(slug),
 currency text not null check(currency in ('USD','EUR','GBP')),
 amount_minor integer not null check(amount_minor>0),
 provider_plan_id text not null check(provider_plan_id ~ '^P-[A-Z0-9]+$'),
 active boolean not null default false,
 created_at timestamptz not null default now(),
 primary key(environment,product_slug,currency,amount_minor),
 unique(environment,provider_plan_id)
);
create table if not exists public.paypal_checkout_intents (
 id uuid primary key default gen_random_uuid(),
 environment text not null check(environment in ('sandbox','live')),
 user_id uuid not null references auth.users(id) on delete cascade,
 product_slug text not null references public.products(slug),
 business_name text not null check(length(business_name) between 2 and 80),
 country text not null check(country ~ '^[A-Z]{2}$' and country<>'IN'),
 currency text not null check(currency in ('USD','EUR','GBP')),
 amount_minor integer not null check(amount_minor>0),
 provider_plan_id text not null,
 subscription_id text,
 approval_url text,
 state text not null check(state in ('creating','awaiting_approval','paid','closed')),
 last_paid_at timestamptz,
 created_at timestamptz not null default now(),
 foreign key(environment,provider_plan_id) references public.paypal_plan_registry(environment,provider_plan_id),
 unique(environment,subscription_id)
);
create unique index if not exists paypal_one_open_intent on public.paypal_checkout_intents(environment,user_id,product_slug) where state in ('creating','awaiting_approval','paid');
create table if not exists public.paypal_event_receipts (
 environment text not null check(environment in ('sandbox','live')),
 event_id text not null check(length(event_id) between 1 and 150),
 event_type text not null,
 subscription_id text,
 payment_id text,
 received_at timestamptz not null default now(),
 primary key(environment,event_id)
);
alter table public.paypal_plan_registry enable row level security;
alter table public.paypal_checkout_intents enable row level security;
alter table public.paypal_event_receipts enable row level security;
revoke all on public.paypal_plan_registry,public.paypal_checkout_intents,public.paypal_event_receipts from public,anon,authenticated;
grant select,insert,update,delete on public.paypal_plan_registry,public.paypal_checkout_intents,public.paypal_event_receipts to service_role;

-- Only a service-role server can call this function after cryptographic provider verification.
-- Security invoker: no privilege escalation. Entire event application is atomic.
create or replace function public.paypal_apply_verified_event(
 p_environment text,p_event text,p_type text,p_subscription text,p_payment text,
 p_paid_at timestamptz,p_period_end timestamptz,p_status text
) returns text language plpgsql security invoker set search_path='' as $$
declare i public.paypal_checkout_intents%rowtype; w public.product_workspaces%rowtype; existing_payment public.workspace_payments%rowtype; inserted integer; ref text;
begin
 if current_user <> 'service_role' then raise exception 'Unauthorized billing writer'; end if;
 if p_environment not in ('sandbox','live') or p_status not in ('active','cancelled','past_due','expired') then raise exception 'Invalid event'; end if;
 if p_type not in ('PAYMENT.SALE.COMPLETED','PAYMENT.SALE.REFUNDED','PAYMENT.SALE.REVERSED','BILLING.SUBSCRIPTION.CANCELLED','BILLING.SUBSCRIPTION.SUSPENDED','BILLING.SUBSCRIPTION.EXPIRED','BILLING.SUBSCRIPTION.PAYMENT.FAILED') then raise exception 'Unsupported event'; end if;
 insert into public.paypal_event_receipts(environment,event_id,event_type,subscription_id,payment_id) values(p_environment,p_event,p_type,p_subscription,p_payment) on conflict do nothing;
 get diagnostics inserted=row_count;if inserted=0 then return 'duplicate_event';end if;
 -- Sandbox verifies provider payment events but never writes to live or simulator workspaces.
 if p_type in ('PAYMENT.SALE.REFUNDED','PAYMENT.SALE.REVERSED') then
  if p_environment='sandbox' then return 'sandbox_refund_verified';end if;
  select * into existing_payment from public.workspace_payments where provider='paypal' and payment_ref=p_payment;
  if not found then raise exception 'Unreconciled refund or reversal';end if;
  select * into w from public.product_workspaces where id=existing_payment.workspace_id and environment='live' for update;
  if not found then raise exception 'Unreconciled workspace';end if;
  -- Do not suspend a newly purchased unrelated subscription for a refund of an older payment.
  if exists(select 1 from public.paypal_event_receipts e where e.environment='live' and e.payment_id=p_payment and e.event_type='PAYMENT.SALE.COMPLETED' and e.subscription_id=w.payment_ref) then update public.product_workspaces set status='past_due',updated_at=now() where id=w.id;end if;
  return 'refund_review';
 end if;
 select * into i from public.paypal_checkout_intents where environment=p_environment and subscription_id=p_subscription for update;
 if not found then raise exception 'Unknown intent';end if;
 if p_type='PAYMENT.SALE.COMPLETED' then
  if p_status<>'active' or p_payment is null or p_paid_at is null or p_period_end is null or p_period_end<=p_paid_at or p_period_end>p_paid_at+interval '35 days' then raise exception 'Invalid payment data';end if;
  if i.state='closed' then return 'closed_intent';end if;
  if exists(select 1 from public.paypal_event_receipts e where e.environment=p_environment and e.payment_id=p_payment and e.event_type='PAYMENT.SALE.COMPLETED' and e.event_id<>p_event) then return 'duplicate_payment';end if;
  if i.last_paid_at is not null and p_paid_at<i.last_paid_at then return 'old_payment';end if;
  if p_environment='sandbox' then update public.paypal_checkout_intents set state='paid',last_paid_at=p_paid_at where id=i.id;return 'sandbox_verified_no_live_access';end if;
  select * into w from public.product_workspaces where user_id=i.user_id and product_slug=i.product_slug and environment='live' for update;
  if found then
   if w.status='active' and w.period_end>now() and w.payment_ref<>p_subscription then raise exception 'Conflicting active subscription';end if;
   update public.product_workspaces set payment_ref=p_subscription,currency=i.currency,amount_minor=i.amount_minor,status='active',period_end=p_period_end,updated_at=now() where id=w.id returning * into w;
  else
   ref='w-'||replace(i.id::text,'-','');
   insert into public.product_workspaces(user_id,product_slug,environment,business_name,subdomain,plan_key,currency,amount_minor,status,payment_provider,payment_state,payment_ref,period_end)
   values(i.user_id,i.product_slug,'live',i.business_name,ref,'starter_monthly',i.currency,i.amount_minor,'active','paypal','paid',p_subscription,p_period_end) returning * into w;
  end if;
  insert into public.workspace_payments(workspace_id,provider,payment_ref,currency,amount_minor,state,created_at) values(w.id,'paypal',p_payment,i.currency,i.amount_minor,'paid',p_paid_at);
  update public.paypal_checkout_intents set state='paid',last_paid_at=p_paid_at where id=i.id;
  return 'paid';
 else
  if p_status='active' or p_paid_at is null then raise exception 'Invalid lifecycle event';end if;
  if i.last_paid_at is not null and p_paid_at<i.last_paid_at then return 'old_lifecycle_event';end if;
  if p_status in ('cancelled','expired') then update public.paypal_checkout_intents set state='closed' where id=i.id;end if;
  if p_environment='live' then update public.product_workspaces set status=p_status,updated_at=now() where user_id=i.user_id and product_slug=i.product_slug and environment='live' and payment_ref=p_subscription;end if;
  return 'lifecycle_applied';
 end if;
end;
$$;
revoke all on function public.paypal_apply_verified_event(text,text,text,text,text,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function public.paypal_apply_verified_event(text,text,text,text,text,timestamptz,timestamptz,text) to service_role;
commit;
