begin;
insert into auth.users(id,email_confirmed_at,is_anonymous) values ('00000000-0000-4000-b000-000000001234',now(),false);
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-4000-b000-000000001234","is_anonymous":false,"role":"authenticated"}';
insert into public.eb_trials(slug,business) values ('orderflow','QA');
insert into public.eb_schedules(workspace_id,cadence,zone,hour) select id,7,'Asia/Kolkata',0 from public.product_workspaces where environment='trial';reset role;
select eb_internal.deliver_reports();select eb_internal.deliver_reports() second_run,(select count(*) from public.eb_documents where user_id='00000000-0000-4000-b000-000000001234') reports;
rollback;