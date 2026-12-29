alter table public.paypal_plan_registry add column billing_term text not null default 'monthly' check (billing_term in ('monthly','annual'));
alter table public.product_workspaces drop constraint product_workspaces_plan_key_check, add constraint product_workspaces_plan_key_check check ((environment='trial' and plan_key='trial_14') or (environment<>'trial' and plan_key='starter_monthly') or (environment='live' and plan_key='annual'));
CREATE OR REPLACE FUNCTION public.paypal_live_apply_event(p_event text, p_type text, p_subscription text, p_payment text, p_event_at timestamp with time zone, p_paid_at timestamp with time zone, p_period_end timestamp with time zone, p_currency text, p_amount_minor integer)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 term text;
 i public.paypal_checkout_intents%rowtype;
 w public.product_workspaces%rowtype;
 pay public.workspace_payments%rowtype;
 subref text;
 is_refund boolean;
 changed integer;
begin
 if current_user <> 'service_role' then raise exception 'Unauthorized'; end if;
 if p_event is null or char_length(p_event) not between 3 and 150 or p_event_at is null or p_event_at>now()+interval '5 minutes' then raise exception 'Invalid event';end if;
 if p_type not in ('PAYMENT.SALE.COMPLETED','PAYMENT.SALE.REFUNDED','PAYMENT.SALE.REVERSED','BILLING.SUBSCRIPTION.CANCELLED','BILLING.SUBSCRIPTION.EXPIRED','BILLING.SUBSCRIPTION.SUSPENDED','BILLING.SUBSCRIPTION.PAYMENT.FAILED') then raise exception 'Unsupported event';end if;
 if exists(select 1 from public.paypal_event_receipts where environment='live' and event_id=p_event) then return 'duplicate_event';end if;
 is_refund=p_type in ('PAYMENT.SALE.REFUNDED','PAYMENT.SALE.REVERSED');
 if is_refund then
  if p_payment is null or p_payment !~ '^[A-Za-z0-9-]{3,50}$' then raise exception 'Invalid refund reference';end if;
  select * into pay from public.workspace_payments where provider='paypal' and payment_ref=p_payment;
  if not found then raise exception 'Unreconciled refund';end if;
  select subscription_id into subref from public.paypal_event_receipts where environment='live' and event_type='PAYMENT.SALE.COMPLETED' and payment_id=p_payment limit 1;
 else
  subref=p_subscription;
 end if;
 if subref is null or subref !~ '^I-[A-Z0-9]+$' then raise exception 'Invalid subscription';end if;
 select * into i from public.paypal_checkout_intents where environment='live' and subscription_id=subref for update;
 if not found then raise exception 'Unknown subscription';end if;
 if p_event_at<i.created_at-interval '5 minutes' then raise exception 'Event predates intent';end if;
 insert into public.paypal_event_receipts(environment,event_id,event_type,subscription_id,payment_id) values('live',p_event,p_type,subref,p_payment) on conflict do nothing;
 get diagnostics changed=row_count;
 if changed=0 then return 'duplicate_event';end if;
 if is_refund then
  select * into w from public.product_workspaces where id=pay.workspace_id and environment='live' for update;
  if not found or w.user_id<>i.user_id or w.product_slug<>i.product_slug then raise exception 'Refund ownership mismatch';end if;
  if w.payment_ref=subref and pay.created_at=i.last_paid_at then
   update public.product_workspaces set status='past_due',updated_at=now() where id=w.id;
   update public.paypal_checkout_intents set last_lifecycle_at=greatest(coalesce(last_lifecycle_at,p_event_at),p_event_at) where id=i.id;
   return 'refund_review';
  end if;
  return 'older_refund_review';
 end if;
 if p_type='PAYMENT.SALE.COMPLETED' then
  select billing_term into term from public.paypal_plan_registry where environment='live' and provider_plan_id=i.provider_plan_id;
  if term is null or (term='annual' and p_period_end < p_paid_at+interval '330 days') then raise exception 'Invalid billing term';end if;
  if p_payment is null or p_payment !~ '^[A-Za-z0-9-]{3,50}$' or p_paid_at is null or p_period_end is null or p_paid_at<i.created_at-interval '5 minutes' or p_paid_at>now()+interval '5 minutes' or p_period_end<=now() or p_period_end<=p_paid_at or p_period_end>p_paid_at+(case when term='annual' then interval '370 days' else interval '35 days' end) or p_currency is distinct from i.currency or p_amount_minor is distinct from i.amount_minor then raise exception 'Invalid payment proof';end if;
  if not exists(select 1 from public.paypal_plan_registry r where r.environment='live' and r.product_slug=i.product_slug and r.currency=i.currency and r.amount_minor=i.amount_minor and r.provider_plan_id=i.provider_plan_id) then raise exception 'Plan mismatch';end if;
  if exists(select 1 from public.workspace_payments where provider='paypal' and payment_ref=p_payment) then
   if exists(select 1 from public.paypal_event_receipts where environment='live' and event_type='PAYMENT.SALE.COMPLETED' and payment_id=p_payment and subscription_id=subref and event_id<>p_event) then return 'duplicate_payment';end if;
   raise exception 'Conflicting payment reference';
  end if;
  if i.state='closed' then raise exception 'Paid closed intent requires review';end if;
  if i.state not in ('awaiting_approval','paid') then raise exception 'Intent not attached';end if;
  if i.last_paid_at is not null and p_paid_at<=i.last_paid_at then raise exception 'Out of order payment requires review';end if;
  if i.last_lifecycle_at is not null and p_paid_at<=i.last_lifecycle_at then raise exception 'Payment predates lifecycle review';end if;
  select * into w from public.product_workspaces where user_id=i.user_id and product_slug=i.product_slug and environment='live' for update;
  if found then
   if w.status='active' and w.period_end>now() and w.payment_ref<>subref then raise exception 'Conflicting active subscription';end if;
   update public.product_workspaces set plan_key=case when term='annual' then 'annual' else 'starter_monthly' end,payment_ref=subref,currency=i.currency,amount_minor=i.amount_minor,status='active',period_end=p_period_end,updated_at=now() where id=w.id returning * into w;
  else
   insert into public.product_workspaces(user_id,product_slug,environment,business_name,subdomain,plan_key,currency,amount_minor,status,payment_provider,payment_state,payment_ref,period_end) values(i.user_id,i.product_slug,'live',i.business_name,'w-'||replace(i.id::text,'-',''),case when term='annual' then 'annual' else 'starter_monthly' end,i.currency,i.amount_minor,'active','paypal','paid',subref,p_period_end) returning * into w;
  end if;
  insert into public.workspace_payments(workspace_id,provider,payment_ref,currency,amount_minor,state,created_at) values(w.id,'paypal',p_payment,i.currency,i.amount_minor,'paid',p_paid_at);
  update public.paypal_checkout_intents set state='paid',last_paid_at=p_paid_at where id=i.id;
  return 'paid';
 end if;
 if i.last_lifecycle_at is not null and p_event_at<=i.last_lifecycle_at then return 'older_lifecycle';end if;
 if i.last_paid_at is not null and p_event_at<i.last_paid_at then return 'older_lifecycle';end if;
 if i.state='closed' then return 'closed_intent';end if;
 update public.paypal_checkout_intents set last_lifecycle_at=p_event_at,state=case when p_type in ('BILLING.SUBSCRIPTION.CANCELLED','BILLING.SUBSCRIPTION.EXPIRED') then 'closed' else state end where id=i.id;
 if p_type='BILLING.SUBSCRIPTION.CANCELLED' then
  -- Honor a successfully paid term; do not renew after cancellation.
  update public.product_workspaces set status=case when status='active' and period_end>now() then 'active' else 'cancelled' end,updated_at=now() where user_id=i.user_id and product_slug=i.product_slug and environment='live' and payment_ref=subref;
 elsif p_type='BILLING.SUBSCRIPTION.EXPIRED' then
  update public.product_workspaces set status='expired',updated_at=now() where user_id=i.user_id and product_slug=i.product_slug and environment='live' and payment_ref=subref;
 else
  update public.product_workspaces set status='past_due',updated_at=now() where user_id=i.user_id and product_slug=i.product_slug and environment='live' and payment_ref=subref;
 end if;
 return 'lifecycle_applied';
end;$function$;