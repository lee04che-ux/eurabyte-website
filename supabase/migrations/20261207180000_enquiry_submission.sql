create schema if not exists private;

create table private.enquiry_submission_config (
  singleton boolean primary key default true check (singleton),
  token_hash text not null check (length(token_hash) = 64)
);

create index enquiries_email_created_idx on public.enquiries (lower(email), created_at desc);

create function public.submit_website_enquiry(submission_token text, enquiry jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  enquiry_id uuid;
  sender_email text := lower(btrim(enquiry->>'email'));
begin
  if not exists (
    select 1 from private.enquiry_submission_config
    where token_hash = encode(sha256(convert_to(submission_token, 'UTF8')), 'hex')
  ) then
    raise exception 'Invalid submission credential' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(sender_email, 0));
  if (
    select count(*) from public.enquiries
    where lower(email) = sender_email and created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'Enquiry submission limit reached' using errcode = 'P0001';
  end if;

  insert into public.enquiries (name, email, company, country, service, budget, timeline, details, consent_at)
  values (
    enquiry->>'name', sender_email, enquiry->>'company', enquiry->>'country',
    enquiry->>'service', enquiry->>'budget', enquiry->>'timeline', enquiry->>'details', now()
  )
  returning id into enquiry_id;

  return enquiry_id;
end;
$$;

revoke all on function public.submit_website_enquiry(text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_website_enquiry(text, jsonb) to anon;
