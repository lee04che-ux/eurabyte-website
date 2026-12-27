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

### Scoped enquiry submissions
For deployments that do not need admin access, apply the SQL in
`supabase/migrations/20261207180000_enquiry_submission.sql` after the base schema.
Generate a random 32-byte token encoded as hex. Store its SHA-256 hash in
`private.enquiry_submission_config` and set the token itself as the server-only
`ENQUIRY_SUBMISSION_TOKEN` environment variable. The form uses this credential
to insert enquiries. The admin dashboard still uses `SUPABASE_SERVICE_ROLE_KEY`
and `ADMIN_EMAILS`.

## 4. Email notifications (optional)
1. Create a Resend account at https://resend.com.
2. Verify the sending domain and configure the DNS records Resend provides.
3. Set RESEND_API_KEY, CONTACT_FROM_EMAIL (for example `EURABYTE <contactus@eurabyte.com>`) and CONTACT_TO_EMAIL.
4. Submit a test enquiry and check both notification and acknowledgement emails.

Do not use a sender address until the domain is verified by the email provider.

## 5. HubSpot (optional)
Create a HubSpot private app with permission to create/read contacts, then set HUBSPOT_ACCESS_TOKEN in the deployment environment. The integration creates a contact on enquiry submission and preserves existing HubSpot contacts when the email already exists. Supabase stores the full enquiry and campaign attribution. A failed CRM request is logged, and the enquiry remains available in Supabase.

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

## Campaign attribution

Tag campaign links with UTM parameters such as `utm_source=linkedin&utm_medium=social&utm_campaign=launch`. The form saves those labels with the enquiry, and the admin dashboard groups loaded enquiries by source. Apply the enquiry attribution migration before deploying this version.

## Product suite and PayPal sandbox
The public `/products` catalogue and 17 detail routes showcase the local pilot workflows. Product enquiry links preselect the appropriate service and add the selected product name to the existing consent-based enquiry. Hosted product subscriptions are not enabled.

Engineering-only PayPal sandbox test: visit `/products/checkout-test` on a **local or approved Preview URL**. Set `PAYPAL_SANDBOX_CLIENT_ID` and `PAYPAL_SANDBOX_CLIENT_SECRET` in server-side environment variables. Never paste secrets in chat or commit them; use Vercel Preview environment variables or a gitignored `.env.local`. Set `PAYPAL_SANDBOX_SESSION_SECRET` to a cryptographically random secret (32+ characters) and `PAYPAL_SANDBOX_ACCESS_CODE` to a separate random secret (16+ characters); keep both confidential. Set `PAYPAL_SANDBOX_RETURN_ORIGIN` to the exact trusted origin (HTTPS in Preview; HTTP localhost allowed), with no trailing slash, and enable `PAYPAL_SANDBOX_TEST_ENABLED=true`. Preview deploy must be configured and test endpoint protected; don't expose actual client secrets or code to the browser. For local random secrets, use `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` twice. Use a PayPal sandbox buyer, not real credentials; test price is fixed server-side at USD 1.00. Create and capture use Orders V2 and verify session, origin, order reference, amount, currency and completed capture. No live endpoint exists, no actual products are unlocked, and no recurring billing is enabled. Production explicitly disables the test routes.

Production gateway needs verified merchant onboarding, approved legal/signatory ownership, pricing, invoicing/tax treatment and refund terms, secure persistently stored payment records, idempotency across sessions, verified webhooks and entitlement management, plus live environment/sandbox acceptance. As an Indian PayPal merchant, international payments are supported; domestic Indian payments are not. Do not enable production charges before these gates pass.
