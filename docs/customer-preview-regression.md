# Customer preview regression

Preview branch only: integration/paypal-billing-preflight. No production promotion or wildcard reassignment.

- Canonical auth origin; generated workspace labels route to single trusted origin. Callback codes are not forwarded.
- Checkout uses the active regional price catalogue for display, retaining a fixed EUR 49 sandbox PayPal pilot. Regional live collection is not implemented.
- Native XLSX export with separate record, line-item and additional tax worksheets; structured row entry; legacy records supported.
- Invoice and quotation support a per-document logo, currency and non-compounding named taxes.
- PayPal merchant claim is explicitly deferred. Payment remains unverified and must not activate a workspace.

Run: `node --test scripts/auth-origin.test.mjs scripts/customer-tools.test.mjs`.

