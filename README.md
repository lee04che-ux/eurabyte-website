# EURABYTE website

A Next.js 15 starter for eurabyte.com with public pages, a project enquiry form, Supabase persistence, optional Resend email notifications and optional HubSpot contact sync.

## 1. Requirements
- Node.js 20.9+
- A Supabase project
- A Vercel account for deployment
- Optional: Resend and HubSpot accounts

## 2. Run locally
```bash
npm install
cp .env.example .env.local
npm run dev
```
Open http://localhost:3000.

The contact form will not store enquiries until Supabase is configured.

## 3. Configure Supabase
1. Create a project at https://supabase.com.
2. Open Project Settings -> API and copy the Project URL, anon/public key and service_role key.
3. In Supabase SQL Editor, run `supabase/schema.sql`.
4. Add values to `.env.local`:
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
   - SUPABASE_SERVICE_ROLE_KEY
   - ADMIN_EMAILS (comma-separated admin email allowlist)

Keep the service-role key server-side only. Never prefix it with NEXT_PUBLIC_ or commit it to Git.

## 4. Email notifications (optional)
1. Create a Resend account at https://resend.com.
2. Verify the sending domain and configure the DNS records Resend provides.
3. Set RESEND_API_KEY, CONTACT_FROM_EMAIL (for example `EURABYTE <hello@eurabyte.com>`) and CONTACT_TO_EMAIL.
4. Submit a test enquiry and check both notification and acknowledgement emails.

Do not use a sender address until the domain is verified by the email provider.

## 5. HubSpot (optional)
Create a HubSpot private app with permission to create/read contacts, then set HUBSPOT_ACCESS_TOKEN in the deployment environment. The current integration creates a contact on enquiry submission. For production-grade syncing, add duplicate-contact handling, consent/property mapping and a retry queue.

## 6. Deploy to Vercel
1. Push this project to a private GitHub repository.
2. Import the repository at https://vercel.com.
3. Add every required environment variable from `.env.example` in Vercel Project Settings -> Environment Variables.
4. Deploy and test the generated `*.vercel.app` URL.
5. In Vercel Project Settings -> Domains, add `eurabyte.com` and `www.eurabyte.com`.
6. Vercel will show the exact DNS records required for your project.

## 7. Connect GoDaddy
1. Sign in to GoDaddy -> Domain Portfolio -> eurabyte.com -> DNS.
2. Add/update only the DNS records shown in Vercel's domain setup screen.
3. Common Vercel setup uses an A record for `@` and a CNAME for `www`, but use the exact values Vercel displays for this project.
4. Remove conflicting old records only after confirming they are not used by existing email or other services.
5. Keep MX, SPF, DKIM and DMARC records intact when configuring email.
6. Wait for DNS propagation, then confirm both root and www domains in Vercel.

## 8. Important production work still required
- The admin dashboard is included at `/admin`. Create an administrator in Supabase Auth and add the same email to `ADMIN_EMAILS`. The dashboard uses a server-side email allowlist in addition to Supabase authentication.
- Add CAPTCHA/Turnstile verification and rate limiting before public launch.
- Add a proper HubSpot upsert flow and retry queue.
- Review privacy policy and consent language with a qualified adviser for the jurisdictions you target.
- Add backups, monitoring, error alerts and retention/deletion procedures.
- Verify all case-study wording, client permissions, business address and legal entity details.
- Do not advertise the website as production-ready until database, email, spam protection, domain and security tests pass.

## 9. Project structure
- `app/` public pages and API route
- `components/` shared UI and enquiry form
- `lib/` server-side Supabase client
- `supabase/schema.sql` database table and RLS
- `.env.example` required configuration variables
