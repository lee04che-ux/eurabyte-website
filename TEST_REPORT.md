# Product showcase build verification — 26 December 2026
- Baseline: all 42 deployed source files from the previous EURABYTE favicon-updated source archive matched the SHA-1 identifiers of the verified Vercel production deployment dpl_3ctzsrE6hHekKEQd9yBsswbE6MvP. Existing visual design, enquiry pipeline and admin source preserved.
- New routes: /products, all 17 product-detail routes, /products/checkout-test and sandbox create/capture endpoints. Navigation, homepage, footer and enquiry preselection extended.
- TypeScript checks and Next production build passed with non-secret placeholder public Supabase build variables. Initial build without existing app's required Supabase public variables failed at admin prerender; corrected with placeholders only for local validation.
- Local HTTP smoke tests passed: homepage, catalogue, 17 product pages, preselected enquiry, privacy, sandbox page, unknown product 404; both payment routes returned 503 without configuration.
- Mocked PayPal tests: 4 passed. Tested production/opt-in gate, signed session and same-origin check, fixed amount/host/idempotency/capture verification, and mismatch rejection.
- Not tested: real PayPal sandbox requests, actual Supabase submission, browser visual review or production rollout. No live charges; no real customer data used.
- GitHub target lee04che-ux/eurabyte-website returned 403 on creating a branch; no changes committed. Current main is older than deployed source.
- Existing Vercel team uses Hobby, which is restricted to personal/non-commercial use. No commercial deployment, upgrade or spending undertaken. Production site left unchanged.

## 27 December — OrderFlow hosted pilot slice
- Next.js production build passed with placeholder public environment values; 17 product detail routes and /workspace/orderflow emitted.
- OrderFlow tests passed (validation, totals, duplicate-SKU and price exceptions, approval gate, CSV injection protection, transitions).
- Existing 17-module SQLite pilot: all seven integration test suites passed.
- Cloud SQL migration not executed; two-user RLS and concurrency, browser/mobile/print acceptance, live PayPal and production deployment remain unverified.
