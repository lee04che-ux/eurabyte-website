# PayPal recurring billing rollout — preflight
This branch is based on clean-customer-release (the latest customer-workspace preview at the time of the audit), **not main**. Do not merge or promote until reviewed. Public checkout remains disabled.

## Read-only audit (27 December 2026)
- Vercel production contains sensitive PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET; values were not read or verified with PayPal.
- No sandbox PayPal credentials or webhook ID were present in Vercel.
- Public eurabyte.com resolves to an older production deployment; the newer authenticated product workspace preview contains only a simulated checkout.
- Supabase has product_workspaces, workspace_payments and product_prices. The active product price catalogue has 23 products × 28 currencies; charges must come from a verified server-side price row, not the browser. Current workspace plan_key permits starter_monthly only.
- The production environment variable list did not include a SUPABASE_SERVICE_ROLE_KEY. Provision a server-side least-privilege billing writer (or protected service-role credential) before attempting live writes; never expose it in NEXT_PUBLIC_*.

## Credential setup
In PayPal Developer Dashboard create/select a Sandbox REST app and enter its own client ID and secret into the Vercel Preview environment for this integration branch only (sensitive). Production must use a different Live app and credentials. Add PAYPAL_MODE=sandbox to the same preview branch and PAYPAL_MODE=live to production before preflight. PAYPAL_WEBHOOK_ID must correspond to each app's own webhook, not another environment. Leave checkout disabled.

The read-only preflight command:
```
node --test scripts/paypal-preflight.test.mjs
node --env-file=.env.local scripts/paypal-preflight.mjs
```
For live read-only checks outside production, explicitly set PAYPAL_ALLOW_LIVE_PREFLIGHT=true only in a trusted shell. Do not log or commit env files. The script uses OAuth then reads plan inventory and webhook registration; it never creates payment objects or charges. Its tests mock network responses and are not end-to-end PayPal tests.

## Remaining implementation and release gates
1. Confirm merchant account can receive recurring payments in the relevant countries. PayPal supports fewer currencies than the 28 displayed prices; use an explicit supported settlement currency and show the actual payable amount before approval, not a silent currency conversion. Account-specific limitations apply. INR domestic collection and other unsupported currencies need a separate suitable payment method. No annual price is configured currently; do not invent annual discounts.
2. Build provider plan registry keyed by product, currency, billing interval, immutable server-calculated price and provider environment. PayPal requires separate plans per currency. Correct minor-unit handling for zero-decimal currencies. Map approved plan IDs only; reconcile provider amount/status before checkout.
3. Implement authenticated checkout intent linked to account, product, selected plan and workspace name, server-side subscription creation with request idempotency, approval redirect, and separate pending state. Never grant access based on browser return alone. Keep PayPal sandbox rows isolated from live and simulator.
4. Implement webhook endpoint with PayPal signature verification (using app-specific webhook ID); persist/deduplicate provider event IDs, correlate subscription and payment references, validate plan/currency/amount, and atomically update payments and workspace entitlements. Handle completed, failed, renewed, expired, cancelled, suspended, refunded and reversed payments and out-of-order events. Use service-only writes and RLS for user reads. Do not grant access before real payment verification; reconcile missed webhooks.
5. Sandbox tests: success, declined, cancellation, duplicate/out-of-order events, forged callbacks, wrong amount/currency, renewal, account isolation, receipts, reactivation, and workspace access. Then register the live webhook and verify API access without a charge. Only promote checked source with explicit release decision; never overwrite production with main or simulate a real payment.

Official references:
- https://developer.paypal.com/platforms/subscriptions/integrate/
- https://developer.paypal.com/reference/currency-codes
- https://developer.paypal.com/subscriptions/webhooks/
- https://developer.paypal.com/api/webhooks/v1/verify-webhook-signature-post
- https://vercel.com/docs/environment-variables/managing-environment-variables

## Sandbox credential verification
The first real OAuth request returned HTTP 401. Both Preview values were then replaced directly from the same Sandbox app, with Production values untouched. Rebuild to verify the corrected credentials; no payment is initiated.

## Verified Sandbox pilot results
- Corrected matching Sandbox credentials in Preview; authenticated against PayPal successfully (OAuth, plans, webhooks read permissions).
- OrderFlow Sandbox product PROD-8X0033137W254452A and active monthly plan P-17S60309WV3612938NMYV57A were created and re-read at EUR 49.00 / month. This price was verified using the Supabase SQL connector; the preview Data API returned 401, even after updating the preview publishable key. A one-time explicitly sandbox-only quote was therefore used for provisioning. Do not use this quote as a production price fallback.
- Provisioning flag disabled following successful creation. No buyer subscription or payment occurred.
- Sandbox-only webhook verification endpoint staged with default-disabled flag. It verifies signatures but does not persist events or activate workspaces; registration and actual event delivery tests are pending. Do not use this route for live payments.
- Continue with private transactional payment/event storage, real sandbox subscription creation/approval, entitlement isolation and dynamic price API remediation before live deployment.
