begin; set local role service_role;
do $$
declare i public.paypal_checkout_intents%rowtype; w public.product_workspaces%rowtype; t timestamptz; r text; old_count int;
begin
 select * into strict i from public.paypal_checkout_intents where environment='sandbox' and state='paid';
 select * into strict w from public.product_workspaces where environment='paypal_sandbox' and payment_ref='sandbox:'||i.subscription_id;
 t=greatest(now(),i.last_paid_at+interval '1 second'); 
 r=public.paypal_sandbox_lifecycle('QA-rollback-suspend','BILLING.SUBSCRIPTION.SUSPENDED',i.subscription_id,null,t);
 if r<>'lifecycle_applied' or (select status from public.product_workspaces where id=w.id)<>'past_due' then raise exception 'Suspension test failed'; end if;
 r=public.paypal_sandbox_lifecycle('QA-rollback-suspend','BILLING.SUBSCRIPTION.SUSPENDED',i.subscription_id,null,t);
 if r<>'duplicate_event' then raise exception 'Duplicate test failed'; end if;
 begin
  perform public.paypal_provision_sandbox_workspace(i.id,i.user_id,i.subscription_id,'QA-rollback-old',i.last_paid_at,w.period_end);
  raise exception 'Stale payment was accepted';
 exception when others then if sqlerrm='Stale payment was accepted' then raise; end if; end;
 r=public.paypal_provision_sandbox_workspace(i.id,i.user_id,i.subscription_id,'QA-rollback-renewal',t+interval '1 second',t+interval '30 days');
 if r<>w.subdomain or (select status from public.product_workspaces where id=w.id)<>'active' then raise exception 'Renewal test failed'; end if;
 r=public.paypal_sandbox_lifecycle('QA-rollback-refund','PAYMENT.SALE.REFUNDED',null,'QA-rollback-renewal',t+interval '2 seconds');
 if r<>'lifecycle_applied' or (select status from public.product_workspaces where id=w.id)<>'past_due' then raise exception 'Refund test failed'; end if;
 r=public.paypal_sandbox_lifecycle('QA-rollback-cancel','BILLING.SUBSCRIPTION.CANCELLED',i.subscription_id,null,t+interval '3 seconds');
 if r<>'lifecycle_applied' or (select status from public.product_workspaces where id=w.id)<>'cancelled' or (select state from public.paypal_checkout_intents where id=i.id)<>'closed' then raise exception 'Cancellation test failed'; end if;
end $$;
rollback;
select 'sandbox lifecycle rollback tests passed' as result, (select count(*) from public.product_workspaces where environment='paypal_sandbox' and status='active') as active_sandbox, (select count(*) from public.workspace_payments where payment_ref like 'sandbox:QA-rollback%') as test_data_remaining;