alter table public.eb_requests add column requested_products text[];
create function public.eb_validate_request() returns trigger language plpgsql set search_path='' as $$
begin
 if new.sku='business' then
 if new.requested_products is null or cardinality(new.requested_products)<>5 or array_ndims(new.requested_products)<>1 or (select count(distinct sku) from public.eb_offers where currency=new.currency and sku=any(new.requested_products) and tier in ('Basic','Standard','Advanced'))<>5 then raise exception 'Select five different products' using errcode='23514'; end if;
 elsif new.requested_products is not null then raise exception 'Selection only available on Business' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function public.eb_validate_request() from public,anon,authenticated;
create trigger eb_check_products before insert or update on public.eb_requests for each row execute function public.eb_validate_request();
grant insert(requested_products),update(requested_products) on public.eb_requests to authenticated;
