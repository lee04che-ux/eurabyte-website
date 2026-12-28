# Authentication routing and sandbox release gate
This commit is for integration/paypal-billing-preflight only. Production domains and clean-customer-release wildcard aliases must not be modified without release approval.

## Configuration
- Add this **exact** Supabase redirect URL, retaining all existing legitimate production URLs: https://eurabyte-website-git-integration-p-f83f44-lee04che-uxs-projects.vercel.app/auth/callback
- Do not use unrestricted `https://**` or `https://*.vercel.app/**` redirect rules. Keep the existing Site URL intact.
- Future tenant addresses are navigation aliases: redirect to the central same-origin workspace path and authenticate there. A new tenant no longer requires a separate OAuth redirect entry. Do not update the present wildcard mapping until a reviewed production cutover, and verify wildcard DNS/TLS independent of OAuth.
- A preview checkout smoke test must return to the testing URL, never the public production homepage.

## Open gates (not signed off)
- Actual Google sign-in plus sign-out, password reset and two-account tenant isolation; existing wildcard currently points to a different branch.
- Actual provider checkout, verified buyer approval/payment and entitlement write pipeline. Previous PayPal OAuth, plan read and webhook registration checks passed. Subscription create produced APPROVAL_PENDING; repeated identical request id unexpectedly created another subscription, and cleanup of unapproved subscription returned HTTP 404. One-time mutating test is disabled for regular builds until duplicate prevention and cleanup are safely addressed. This is not a passed test.
- Existing preview Supabase Data API 401 must be resolved. No production payment or release approval.
