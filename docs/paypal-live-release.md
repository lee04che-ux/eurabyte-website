# Live subscription pilot — operational release gate

Initial scope: OrderFlow / EUR 49.00 monthly / Germany. The provider plan and database registry remain inactive until verified checkout acceptance. No charges were made by setup.

Production-only secrets: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_LIVE_WRITER_KEY. Never commit values or reuse sandbox secrets. PAYPAL_MODE=live. The database bridge source uses a deployment placeholder; inject only SHA-256 of a generated production writer key when deploying the Supabase Edge Function (the raw key belongs only in Vercel's sensitive environment variable). The function denies access when placeholder is unresolved.

Separate controls:
- PAYPAL_LIVE_WEBHOOK_ID and PAYPAL_LIVE_WEBHOOK_ENABLED=true: register only against the permanent, dedicated `https://live-webhook.apps.eurabyte.com/api/paypal/live-webhook` after the staged production deployment is assigned to that verified hostname with sales closed. Validate signature handling and database writer. One-shot PAYPAL_LIVE_WEBHOOK_PREPARE=register-dedicated-closed-v1 registers the inactive receiver only after a public health probe and verified inactive plan; disable immediately after success.
- PAYPAL_LIVE_CHECKOUT_ENABLED=true: only after a controlled real purchase has been approved, the exact PayPal plan activated, its registry row enabled, webhook delivery confirmed, and all required legal/customer-facing terms reviewed. For the controlled pilot set PAYPAL_LIVE_CHECKOUT_ACCESS=pilot and PAYPAL_LIVE_CHECKOUT_TEST_USER_ID to the approved buyer account UUID. Missing or unknown access mode denies every buyer. Only after a real approved purchase and independent verification set PAYPAL_LIVE_CHECKOUT_ACCESS=public.
- Leave the one-shot catalog flags disabled.
- Payment proof requires a matching verified signature, provider subscription, exact registered plan, matching custom intent ID, and completed transaction. Return URL never grants access.
- Cancellation preserves the successfully paid term but closes the recurring intent. Refund/reversal of the most recent payment suspends access; older refunds are recorded for review. A closed intent receiving a new payment fails for manual reconciliation. Customer records are retained.
- Confirm actual provider receipts and account isolation before enabling additional currencies/products. PayPal domestic India checkout is not enabled by this integration.
- Monitor PAYPAL_LIVE_WEBHOOK_RECONCILIATION_REQUIRED and PAYPAL_LIVE_CHECKOUT_RECONCILIATION_REQUIRED in runtime logs. A non-2xx webhook is unresolved; investigate and retry provider delivery; do not manually bypass verification. Never activate a workspace from a browser redirect. 
- Database rollback-only QA script may be run only while the sandbox QA identity has no live account or intent; it creates temporary records within one transaction then rolls them back. No genuine payment required for these SQL assertions.
