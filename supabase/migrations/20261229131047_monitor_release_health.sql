create function eb_internal.check_release() returns void language plpgsql set search_path='' as $$
begin
 if (select count(*) from public.eb_offers)<>700 or (select count(distinct currency) from public.eb_offers)<>28 or exists(select 1 from public.eb_offers where annual<>round(monthly*9.6) or monthly<=0) then raise exception 'Offer catalog needs review';end if;
 if exists(select 1 from pg_catalog.pg_class where relnamespace='public'::regnamespace and relkind in ('r','p') and not relrowsecurity) then raise exception 'Public table without RLS';end if;
 if not exists(select 1 from cron.job j join cron.job_run_details d using(jobid) where j.jobname='eb-private-workspace-summaries' and j.active and d.status='succeeded' and d.end_time>now()-interval '35 minutes') then raise exception 'Workspace report delivery delayed';end if;
end $$;
revoke all on function eb_internal.check_release() from public,anon,authenticated;
select eb_internal.check_release();
select cron.schedule('eb-release-checks','7,37 * * * *','select eb_internal.check_release()');