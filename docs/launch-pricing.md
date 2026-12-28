# Proposed EURABYTE single-product introductory pricing (28 December 2026)
Existing 23-product catalogue has 644 active fixed price rows; INR 3,999 and EUR/USD 49 per product/month are not competitive with established, broader suites. Do not change live prices, existing subscriptions or PayPal plans until provider plans and entitlements are reconciled and verified. The preview shows proposed launch prices only, not a promise of a currently purchasable plan.

| Market / actual charge currency | Monthly price for one product | Checkout |
|---|---:|---|
| India / INR | ₹399 | Domestic gateway after onboarding |
| International / USD | $7.99 | PayPal after verified live activation |
| International / EUR | €7.49 | PayPal after verified live activation |
| International / GBP | £6.49 | PayPal after verified live activation |

Fixed local offers rather than an unverified dynamic FX rate. A customer outside India selects one supported currency before approval. No silent conversion from displayed INR, no claim of INR PayPal acceptance. Indian PayPal merchants cannot take domestic PayPal transactions; PayPal converts and transfers proceeds to the merchant's linked Indian bank account, subject to merchant verification, fees and conversion. Published India international receiving fee: 4.40% + fixed fee; confirm account-specific terms.
Benchmark: Zoho Books Standard ₹899/month (₹749 annually); Zoho CRM Standard ₹1,300/user/month billed monthly; Odoo Standard US$24.90/user/month annual displayed offer (regional and promotional differences). EURABYTE has narrower product scope, hence an introductory lower entry point. Quote future bundle and annual pricing only once multi-product access and annual billing are implemented, not now.
Sources:
- https://www.zoho.com/in/books/pricing/pricing-comparison.html
- https://www.zoho.com/crm/complete-feature-list.html
- https://www.odoo.com/pricing
- https://www.paypal.com/in/business/paypal-business-fees
- https://securepayments.paypal.com/in/cshelp/article/can-i-use-paypal-to-receive-payments-from-indian-customers-help1049
- https://developer.paypal.com/reference/currency-codes
- https://razorpay.com/docs/payments/international-payments

Live activation gate: registered merchant is eligible for recurring international payments; provider plan IDs mapped to immutable exact approved currency/amount/month; signature-verified webhook and idempotent fulfillment; sandbox success/refund/failed/cancel/replay tests; domestic gateway separately approved. Keep existing EUR49 sandbox simulator explicitly labelled.
