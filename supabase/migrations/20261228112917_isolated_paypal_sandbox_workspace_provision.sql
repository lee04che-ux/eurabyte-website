-- Isolated PayPal sandbox workspace, deliberately distinct from live and demo-simulator records.
alter table public.product_workspaces drop constraint product_workspaces_environment_check,
 add constraint product_workspaces_environment_check check (environment in ('sandbox','live','paypal_sandbox'));
alter table public.product_workspaces drop constraint product_workspaces_check,
 add constraint product_workspaces_check check (
 (environment='sandbox' and payment_provider='simulator' and payment_state='simulated_paid') or
 (environment='live' and payment_provider='paypal' and payment_state='paid') or
 (environment='paypal_sandbox' and payment_provider='paypal' and payment_state='paid'
   and payment_ref like 'sandbox:I-%' and subdomain like 'sb-%')
 );
-- Only the sandbox server writer calls this after an authenticated read of a COMPLETED
-- PayPal sandbox transaction; atomic reconciliation, provision and receipt.
create function public.paypal_provision_sandbox_workspace(
 p_intent uuid,p_user uuid,p_subscription text,p_payment text,p_paid_at timestamptz,p_period_end timestamptz
) returns text language plpgsql security invoker set search_path='' as $fn$
declare i public.paypal_checkout_intents%rowtype; w public.product_workspaces%rowtype; receipt public.workspace_payments%rowtype;
begin
 if current_user <> 'service_role' then raise exception 'Unauthorized sandbox writer'; end if;
 if p_subscription is null or p_subscription !~ '^I-[A-Z0-9]+$' or p_payment is null or p_payment !~ '^[A-Za-z0-9-]{3,50}$' or
 p_paid_at is null or p_period_end is null or p_paid_at>now()+interval '5 minutes' or p_paid_at<now()-interval '7 days' or
 p_period_end<=now() or p_period_end<=p_paid_at or p_period_end>p_paid_at+interval '35 days' then raise exception 'Invalid sandbox payment'; end if;
 select * into i from public.paypal_checkout_intents where id=p_intent and user_id=p_user and environment='sandbox'
 and product_slug='orderflow' and country='DE' and currency='EUR' and amount_minor=4900 and subscription_id=p_subscription
 and state in ('awaiting_approval','paid') for update;
 if not found or p_paid_at<i.created_at-interval '5 minutes' or (i.last_paid_at is not null and p_paid_at<i.last_paid_at) then raise exception 'Sandbox intent mismatch'; end if;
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
$fn$;
revoke all on function public.paypal_provision_sandbox_workspace(uuid,uuid,text,text,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.paypal_provision_sandbox_workspace(uuid,uuid,text,text,timestamptz,timestamptz) to service_role;
