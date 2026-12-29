create extension if not exists pg_cron;
create table public.eb_schedules(workspace_id uuid primary key references public.product_workspaces on delete cascade,
 cadence integer not null check(cadence between 0 and 365),zone text not null check(length(zone) between 1 and 75),hour integer not null check(hour between 0 and 23),last_run date,created timestamptz default now());
alter table public.eb_schedules enable row level security;
revoke all on public.eb_schedules from public,anon,authenticated;
grant select,delete,insert(workspace_id,cadence,zone,hour),update(workspace_id,cadence,zone,hour) on public.eb_schedules to authenticated;
create policy own_schedule on public.eb_schedules for all to authenticated using(exists(select 1 from public.product_workspaces w where w.id=workspace_id and w.user_id=auth.uid())) with check(exists(select 1 from public.product_workspaces w where w.id=workspace_id and w.user_id=auth.uid() and w.status='active' and w.period_end>now()) and zone in (select name from pg_timezone_names));
create function eb_internal.deliver_reports() returns int language plpgsql set search_path='' as $$
declare r record; delivered int:=0; items jsonb;
begin
for r in select s.*,w.user_id,w.business_name,w.product_slug,timezone(s.zone,now()) as local_now from public.eb_schedules s join public.product_workspaces w on w.id=s.workspace_id where w.status='active' and w.period_end>now() for update of s skip locked loop
 if extract(hour from r.local_now)<r.hour or (r.last_run is not null and case when r.cadence=0 then date_trunc('month',r.local_now)<=date_trunc('month',r.last_run::timestamp) else r.local_now::date-r.last_run<r.cadence end) then continue;end if;
 select coalesce(jsonb_agg(jsonb_build_array(status,n::text) order by status),'[]'::jsonb) into items from (select status,count(*) n from public.workspace_records where workspace_id=r.workspace_id group by status) g;
 insert into public.eb_documents(workspace_id,user_id,content) values(r.workspace_id,r.user_id,jsonb_build_object('name',r.business_name,'color','#124d56','logo','','title',r.product_slug||' / Status summary / '||r.local_now::date,'lines',jsonb_build_array(jsonb_build_array('As of',to_char(r.local_now,'YYYY-MM-DD HH24:MI')||' '||r.zone),jsonb_build_array('Total records',(select count(*)::text from public.workspace_records where workspace_id=r.workspace_id)))||items));
 update public.eb_schedules set last_run=r.local_now::date where workspace_id=r.workspace_id;
 delivered:=delivered+1;
end loop;
return delivered;
end $$;
revoke all on function eb_internal.deliver_reports() from public,anon,authenticated;
select cron.schedule('eb-private-workspace-summaries','*/15 * * * *','select eb_internal.deliver_reports()');