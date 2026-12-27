alter table public.enquiries add column attribution jsonb not null default '{}'::jsonb;

create or replace function public.submit_website_enquiry(submission_token text, enquiry jsonb)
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

  insert into public.enquiries (name, email, company, country, service, budget, timeline, details, consent_at, attribution)
  values (
    enquiry->>'name', sender_email, enquiry->>'company', enquiry->>'country',
    enquiry->>'service', enquiry->>'budget', enquiry->>'timeline', enquiry->>'details', now(), coalesce(enquiry->'attribution', '{}'::jsonb)
  )
  returning id into enquiry_id;

  return enquiry_id;
end;
$$;
