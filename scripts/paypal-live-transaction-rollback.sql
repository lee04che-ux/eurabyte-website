begin;
set local role service_role;
do $test$
declare uid uuid; iid uuid; a timestamptz:=now()-interval '30 days'; b timestamptz:=now()-interval '2 minutes'; result text; cnt int;
begin
 select user_id into uid from public.paypal_checkout_intents where environment='sandbox' and state='paid' limit 1;
 if uid is null or exists(select 1 from public.paypal_checkout_intents where environment='live' and user_id=uid) or exists(select 1 from public.product_workspaces where environment='live' and user_id=uid) then raise exception 'No isolated test identity';end if;
 insert into public.paypal_checkout_intents(environment,user_id,product_slug,business_name,country,currency,amount_minor,provider_plan_id,subscription_id,state,created_at)
 select 'live',uid,'orderflow','Rollback verification','DE','EUR',4900,provider_plan_id,'I-QATESTROLLBACK','awaiting_approval',a-interval '1 hour' from public.paypal_plan_registry where environment='live' and product_slug='orderflow' and currency='EUR' and amount_minor=4900 returning id into iid;
 if iid is null then raise exception 'Plan fixture missing';end if;
 begin
  perform public.paypal_live_apply_event('QA-INVALID','PAYMENT.SALE.COMPLETED','I-QATESTROLLBACK','QA-SALE-1',a,a,a+interval '31 days','USD',4900);
  raise exception 'Expected failure';
 exception when others then if sqlerrm='Expected failure' then raise;end if;end;
 result:=public.paypal_live_apply_event('QA-FIRST','PAYMENT.SALE.COMPLETED','I-QATESTROLLBACK','QA-SALE-1',a,a,a+interval '31 days','EUR',4900);
 if result<>'paid' then raise exception 'Initial fulfillment failed';end if;
 result:=public.paypal_live_apply_event('QA-FIRST','PAYMENT.SALE.COMPLETED','I-QATESTROLLBACK','QA-SALE-1',a,a,a+interval '31 days','EUR',4900);
 if result<>'duplicate_event' then raise exception 'Duplicate event failed';end if;
 result:=public.paypal_live_apply_event('QA-FIRST-DUP','PAYMENT.SALE.COMPLETED','I-QATESTROLLBACK','QA-SALE-1',a,a,a+interval '31 days','EUR',4900);
 if result<>'duplicate_payment' then raise exception 'Duplicate payment failed';end if;
 result:=public.paypal_live_apply_event('QA-RENEW','PAYMENT.SALE.COMPLETED','I-QATESTROLLBACK','QA-SALE-2',b,b,b+interval '31 days','EUR',4900);
 if result<>'paid' then raise exception 'Renewal failed';end if;
 result:=public.paypal_live_apply_event('QA-OLD-FAIL','BILLING.SUBSCRIPTION.PAYMENT.FAILED','I-QATESTROLLBACK',null,a+interval '1 day',null,null,null,null);
 if result<>'older_lifecycle' then raise exception 'Stale event failure';end if;
 result:=public.paypal_live_apply_event('QA-REFUND-OLD','PAYMENT.SALE.REFUNDED',null,'QA-SALE-1',now()-interval '90 seconds',null,null,null,null);
 if result<>'older_refund_review' then raise exception 'Older refund blocked current access';end if;
 if not exists(select 1 from public.product_workspaces where user_id=uid and environment='live' and status='active' and period_end=b+interval '31 days') then raise exception 'Renewed workspace mismatch';end if;
 result:=public.paypal_live_apply_event('QA-CANCEL','BILLING.SUBSCRIPTION.CANCELLED','I-QATESTROLLBACK',null,now()-interval '1 minute',null,null,null,null);
 if result<>'lifecycle_applied' or not exists(select 1 from public.paypal_checkout_intents where id=iid and state='closed') or not exists(select 1 from public.product_workspaces where user_id=uid and environment='live' and status='active') then raise exception 'Cancellation behavior failed';end if;
 result:=public.paypal_live_apply_event('QA-REFUND','PAYMENT.SALE.REFUNDED',null,'QA-SALE-2',now(),null,null,null,null);
 if result<>'refund_review' or not exists(select 1 from public.product_workspaces where user_id=uid and environment='live' and status='past_due') then raise exception 'Refund failed';end if;
 select count(*) into cnt from public.workspace_payments where payment_ref in ('QA-SALE-1','QA-SALE-2');
 if cnt<>2 then raise exception 'Duplicate payment rows';end if;
end $test$;
rollback;