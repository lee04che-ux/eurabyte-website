begin;insert into auth.users(id,email_confirmed_at,is_anonymous) values ('00000000-0000-4000-b000-000000001234',now(),false);
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-4000-b000-000000001234","is_anonymous":false,"role":"authenticated"}';
insert into public.eb_trials(slug,business) values ('orderflow','QA');

insert into public.workspace_records(workspace_id,id,payload,status) select id,gen_random_uuid(),'{"ref":"QA"}','Draft' from public.product_workspaces where environment='trial';
reset role;
insert into public.product_workspaces(user_id,product_slug,environment,business_name,subdomain,plan_key,currency,amount_minor,status,payment_provider,payment_state,payment_ref,period_end) values ('00000000-0000-4000-b000-000000001234','orderflow','live','QA','w-'||replace(gen_random_uuid()::text,'-',''),'starter_monthly','EUR',1900,'active','paypal','paid','QA-ROLLBACK-'||gen_random_uuid(),now()+interval '30 days');
set local role authenticated;
select w.environment,w.status,count(r.id) records from public.product_workspaces w left join public.workspace_records r on r.workspace_id=w.id where w.user_id=auth.uid() group by 1,2;
rollback;