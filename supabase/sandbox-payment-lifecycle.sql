begin;
alter table public.paypal_checkout_intents add column if not exists last_lifecycle_at timestamptz;
CREATE OR REPLACE FUNCTION public.paypal_provision_sandbox_workspace(p_intent uuid, p_user uuid, p_subscription text, p_payment text, p_paid_at timestamp with time zone, p_period_end timestamp with time zone)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare i public.paypal_checkout_intents%rowtype; w public.product_workspaces%rowtype; receipt public.workspace_payments%rowtype;
begin
 if current_user <> 'service_role' then raise exception 'Unauthorized sandbox writer'; end if;
 if p_subscription is null or p_subscription !~ '^I-[A-Z0-9]+$' or p_payment is null or p_payment !~ '^[A-Za-z0-9-]{3,50}$' or
 p_paid_at is null or p_period_end is null or p_paid_at>now()+interval '5 minutes' or p_paid_at<now()-interval '7 days' or
 p_period_end<=now() or p_period_end<=p_paid_at or p_period_end>p_paid_at+interval '35 days' then raise exception 'Invalid sandbox payment'; end if;
 select * into i from public.paypal_checkout_intents where id=p_intent and user_id=p_user and environment='sandbox'
 and product_slug='orderflow' and country='DE' and currency='EUR' and amount_minor=4900 and subscription_id=p_subscription
 and state in ('awaiting_approval','paid') for update;
 if not found or p_paid_at<i.created_at-interval '5 minutes' or (i.last_paid_at is not null and p_paid_at<i.last_paid_at) or (i.last_lifecycle_at is not null and p_paid_at<=i.last_lifecycle_at) then raise exception 'Sandbox intent mismatch'; end if;
 perform public.paypal_apply_verified_event('sandbox','sandbox-reconcile:'||p_payment,'PAYMENT.SALE.COMPLETED',p_subscription,p_payment,p_paid_at,p_period_end,'active');
 select * into i from public.paypal_checkout_intents where id=p_intent;
 if i.state<>'paid' or i.last_paid_at is distinct from p_paid_at or not exists(select 1 from public.paypal_event_receipts e where e.environment='sandbox' and e.event_type='PAYMENT.SALE.COMPLETED' and e.subscription_id=p_subscription and e.payment_id=p_payment) then raise exception 'Payment reconciliation incomplete'; end if;
 select * into w from public.product_workspaces where user_id=p_user and product_slug='orderflow' and environment='paypal_sandbox' for update;
 if found then
   if w.payment_ref<>'sandbox:'||p_subscription then raise exception 'Conflicting sandbox subscription'; end if;
   update public.product_workspaces set status='active',period_end=p_period_end,updated_at=now() where id=w.id returning * into w;
 else
   insert into public.product_workspaces(user_id,product_slug,environment,business_name,subdomain,plan_key,currency,amount_minor,status,payment_provider,payment_state,payment_ref,period_end)
   values(i.user_id,i.product_slug,'paypal_sandbox',i.business_name,'sb-'||replace(i.id::text,'-',''),'starter_monthly',i.currency,i.amount_minor,'active','paypal','paid','sandbox:'||p_subscription,p_period_end) returning * into w;
 end if;
 insert into public.workspace_payments(workspace_id,provider,payment_ref,currency,amount_minor,state,created_at)
 values(w.id,'paypal','sandbox:'||p_payment,i.currency,i.amount_minor,'paid',p_paid_at) on conflict(payment_ref) do nothing;
 select * into receipt from public.workspace_payments where payment_ref='sandbox:'||p_payment;
 if receipt.workspace_id is distinct from w.id or receipt.currency is distinct from i.currency or receipt.amount_minor is distinct from i.amount_minor or receipt.created_at is distinct from p_paid_at then raise exception 'Conflicting sandbox payment receipt';end if;
 return w.subdomain;
end;
$function$
;
create or replace function public.paypal_sandbox_lifecycle(p_event text,p_type text,p_subscription text,p_payment text,p_event_at timestamptz)
returns text language plpgsql set search_path to '' as $$
declare i public.paypal_checkout_intents%rowtype; w public.product_workspaces%rowtype; receipt public.workspace_payments%rowtype; status_value text; n integer;
begin
 if current_user <> 'service_role' then raise exception 'Unauthorized sandbox lifecycle writer'; end if;
 if p_event is null or length(p_event) not between 1 and 150 or p_event_at is null or p_event_at>now()+interval '5 minutes' then raise exception 'Invalid sandbox event'; end if;
 status_value=case p_type when 'BILLING.SUBSCRIPTION.CANCELLED' then 'cancelled' when 'BILLING.SUBSCRIPTION.EXPIRED' then 'expired' when 'BILLING.SUBSCRIPTION.SUSPENDED' then 'past_due' when 'BILLING.SUBSCRIPTION.PAYMENT.FAILED' then 'past_due' when 'PAYMENT.SALE.REFUNDED' then 'past_due' when 'PAYMENT.SALE.REVERSED' then 'past_due' else null end;
 if status_value is null then raise exception 'Unsupported sandbox event'; end if;
 if p_type in ('PAYMENT.SALE.REFUNDED','PAYMENT.SALE.REVERSED') then
  select * into receipt from public.workspace_payments where provider='paypal' and payment_ref='sandbox:'||p_payment;
  if not found then raise exception 'Unreconciled sandbox refund'; end if;
  select * into w from public.product_workspaces where id=receipt.workspace_id and environment='paypal_sandbox';
  if not found then raise exception 'Unknown sandbox workspace'; end if;
  p_subscription=substring(w.payment_ref from 9);
 end if;
 select * into i from public.paypal_checkout_intents where environment='sandbox' and subscription_id=p_subscription for update;
 if not found then raise exception 'Unknown sandbox intent'; end if;
 if i.product_slug<>'orderflow' or i.currency<>'EUR' or i.amount_minor<>4900 then raise exception 'Pilot mismatch'; end if;
 insert into public.paypal_event_receipts(environment,event_id,event_type,subscription_id,payment_id) values('sandbox',p_event,p_type,p_subscription,p_payment) on conflict do nothing;
 get diagnostics n=row_count; if n=0 then return 'duplicate_event'; end if;
 if p_event_at<i.created_at or (i.last_paid_at is not null and p_event_at<i.last_paid_at) or (i.last_lifecycle_at is not null and p_event_at<=i.last_lifecycle_at) then return 'stale_event'; end if;
 if p_type in ('PAYMENT.SALE.REFUNDED','PAYMENT.SALE.REVERSED') and receipt.created_at is distinct from i.last_paid_at then return 'historical_refund_review'; end if;
 if i.state='closed' then return 'closed_intent'; end if;
 update public.paypal_checkout_intents set last_lifecycle_at=p_event_at,state=case when status_value in ('cancelled','expired') then 'closed' else state end where id=i.id;
 update public.product_workspaces set status=status_value,updated_at=now() where user_id=i.user_id and product_slug=i.product_slug and environment='paypal_sandbox' and payment_ref='sandbox:'||p_subscription;
 return 'lifecycle_applied';
end; $$;
revoke all on function public.paypal_sandbox_lifecycle(text,text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.paypal_sandbox_lifecycle(text,text,text,text,timestamptz) to service_role;
commit;