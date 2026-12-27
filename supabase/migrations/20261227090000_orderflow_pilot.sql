-- Apply only on a separate staging project after review. Admin manually invites
-- approved accounts and inserts their auth.users UUID into the allowlist.
begin;
create table public.orderflow_pilot_accounts (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.orderflow_pilot_accounts enable row level security;
revoke all on public.orderflow_pilot_accounts from anon, authenticated;
grant select on public.orderflow_pilot_accounts to authenticated;
create policy orderflow_pilot_self on public.orderflow_pilot_accounts for select to authenticated using (user_id=(select auth.uid()));

create table public.orderflow_orders (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 payload jsonb not null,
 reference_key text generated always as (lower(btrim(payload->>'reference'))) stored,
 status text not null default 'Draft' check (status in ('Draft','Review','Approved','Fulfilled','Cancelled')),
 version integer not null default 1 check (version>0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id,reference_key)
);
alter table public.orderflow_orders enable row level security;
revoke all on public.orderflow_orders from anon, authenticated;
grant select, insert, update on public.orderflow_orders to authenticated;
-- No delete privilege: cancellation preserves the record.
create policy orderflow_read on public.orderflow_orders for select to authenticated using (
 owner_id=(select auth.uid()) and exists(select 1 from public.orderflow_pilot_accounts a where a.user_id=(select auth.uid())));
create policy orderflow_create on public.orderflow_orders for insert to authenticated with check (
 owner_id=(select auth.uid()) and exists(select 1 from public.orderflow_pilot_accounts a where a.user_id=(select auth.uid())));
create policy orderflow_update on public.orderflow_orders for update to authenticated using (
 owner_id=(select auth.uid()) and exists(select 1 from public.orderflow_pilot_accounts a where a.user_id=(select auth.uid())))
 with check (owner_id=(select auth.uid()) and exists(select 1 from public.orderflow_pilot_accounts a where a.user_id=(select auth.uid())));

create function public.orderflow_validate() returns trigger language plpgsql set search_path = '' as $$
declare line jsonb; sku text; seen text[] := array[]::text[]; qty numeric; price numeric; expected numeric; exception_found boolean := false; odate date; ddate date;
begin
 if tg_op='INSERT' then
  if new.status <> 'Draft' then raise exception 'New orders must start in Draft.'; end if;
  new.version:=1; new.created_at:=now();
 else
  if new.id<>old.id or new.owner_id<>old.owner_id or new.created_at<>old.created_at then raise exception 'Order identity is immutable.'; end if;
  if old.status in ('Fulfilled','Cancelled') then raise exception 'Closed orders cannot be edited.'; end if;
  if old.status='Approved' and new.payload<>old.payload then raise exception 'Approved orders cannot be edited.'; end if;
  if new.status<>old.status and not ((old.status='Draft' and new.status in ('Review','Cancelled')) or (old.status='Review' and new.status in ('Draft','Approved','Cancelled')) or (old.status='Approved' and new.status in ('Fulfilled','Cancelled'))) then raise exception 'Invalid order status transition.'; end if;
  new.version:=old.version+1;
 end if;
 if jsonb_typeof(new.payload) is distinct from 'object' or pg_column_size(new.payload)>100000 then raise exception 'Invalid order payload.'; end if;
 if jsonb_typeof(new.payload->'reference') is distinct from 'string' or length(btrim(new.payload->>'reference')) not between 1 and 80 then raise exception 'Invalid PO reference.'; end if;
 if jsonb_typeof(new.payload->'customer') is distinct from 'string' or length(btrim(new.payload->>'customer')) not between 1 and 160 then raise exception 'Invalid customer.'; end if;
 if coalesce(new.payload->>'currency','') not in ('INR','EUR','USD') or jsonb_typeof(new.payload->'notes') is distinct from 'string' or length(new.payload->>'notes')>2000 then raise exception 'Invalid currency or notes.'; end if;
 if coalesce(new.payload->>'orderDate','') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(new.payload->>'deliveryDate','') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Invalid dates.'; end if;
 odate:=(new.payload->>'orderDate')::date; ddate:=(new.payload->>'deliveryDate')::date;
 if ddate<odate then raise exception 'Delivery must be on or after order date.'; end if;
 if jsonb_typeof(new.payload->'lines') is distinct from 'array' then raise exception 'Order lines must be an array.'; end if;
 if jsonb_array_length(new.payload->'lines') not between 1 and 100 then raise exception 'Add 1–100 order lines.'; end if;
 for line in select value from jsonb_array_elements(new.payload->'lines') loop
  if jsonb_typeof(line->'sku') is distinct from 'string' or length(btrim(line->>'sku')) not between 1 and 100 then raise exception 'Invalid SKU.'; end if;
  if jsonb_typeof(line->'quantity') is distinct from 'number' or jsonb_typeof(line->'unitPrice') is distinct from 'number' or jsonb_typeof(line->'expectedPrice') is distinct from 'number' then raise exception 'Quantity and prices must be numeric.'; end if;
  sku:=lower(btrim(line->>'sku'));qty:=(line->>'quantity')::numeric;price:=(line->>'unitPrice')::numeric;expected:=(line->>'expectedPrice')::numeric;
  if qty not between 1 and 1000000 or qty<>trunc(qty) or price not between 0 and 1000000 or expected not between 0 and 1000000 or price<>round(price,2) or expected<>round(expected,2) then raise exception 'Invalid order quantities or prices.'; end if;
  if sku=any(seen) or price<>expected then exception_found:=true; end if;
  seen:=array_append(seen,sku);
 end loop;
 if new.status in ('Approved','Fulfilled') and exception_found then raise exception 'Resolve price and duplicate-SKU exceptions before approval.'; end if;
 new.updated_at:=now();return new;
end;
$$;
create trigger orderflow_validate before insert or update on public.orderflow_orders for each row execute function public.orderflow_validate();
commit;
