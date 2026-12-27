# EURABYTE product delivery baseline

Founder decision: joint ownership, ₹0 incremental spend. Approved marketing site and PayPal sandbox source; no live merchant checkout, no production database changes, no automatic marketing activation.

## Release 1: OrderFlow
- Web route: /workspace/orderflow, linked from /products/orderflow.
- Public interactive demo uses synthetic data in tab memory only; refresh clears it.
- Invite-only cloud pilot uses Supabase Auth, account-level isolation and an allowlist; default disabled. Do not enable on the live website before staging tests.
- SQL migration enforces allowed statuses, duplicate PO references per owner, date/quantity/price validation, approval exceptions, no mutation of approved data, closed record lock and no delete permission. UI includes searchable register, totals, line editor, CSV and print.
- Unit quantity is currently whole-number only. Finance totals are before any tax/freight. Invoice/OCR/ERP and collaborative company teams are out of scope.
- To test hosted pilot: create a separate Supabase staging project within approved limits; inspect migration; apply migration; create two invite-only test users and add their UUIDs to public.orderflow_pilot_accounts; set NEXT_PUBLIC_ORDERFLOW_PILOT_ENABLED=true and staging public Supabase env values. Check anonymous/other-account denial, version conflicts, malicious payloads, allowed transitions and decimal totals. Run browser desktop/mobile, print, CSV and accessibility acceptance. Use placeholders only, no real data until approved.
- Do not apply migration to the existing website's production data or enable live payments without separate validation.
- Source-control gate: existing repository was reported public by GitHub. Integration branch creation returned 403; repository owner must confirm visibility and enable Contents read/write, then push the isolated branch and review a PR. Never put credentials in code.

## Product delivery roadmap
All 17 already have local Python/SQLite workflows with seven integration test suites. A local pilot is not a production SaaS. Port each to the hosted platform in vertical slices with each module's own validation, authorization, status, exports and acceptance tests.

| Priority | Product | Hosted release scope | Acceptance gate |
|---|---|---|---|
| 1 | OrderFlow | Purchase order register, line validation, approvals | Two-account isolation and full lifecycle |
| 2 | QuoteFlow | Quotes, line totals, discount, tax configuration, PDF | Reconciled calculations and customer-ready PDF |
| 3 | PayFlow | Invoice ledger, receipt entries, balances and aging | Partial payment, settlement and overpayment gates |
| 4 | LeadFlow | Lead register, owner, stage, consent | State transitions and contact eligibility |
| 5 | FollowFlow | Due-date queue, manual reminder drafts | Consent, reply and opt-out suppression |
| 6 | ProcureFlow | RFQs, supplier offers, landed cost | Comparison totals, decision log |
| 7 | BookFlow | Appointments, availability and conflict protection | Concurrent resource booking tests |
| 8 | StockFlow | Movement ledger and availability | Reservation, negative stock and concurrent update tests |
| 9 | InsightFlow | Period report and trend metrics | Reconciliation against entered figures |
| 10 | TeamFlow | Shift schedule, collision protection | Concurrent overlap and permission tests |
| 11 | ReviewFlow | Neutral feedback request and response log | Completion, permission and suppression |
| 12 | RetainFlow | Inactivity segments and eligible drafts | Consent and threshold dates |
| 13 | ConnectFlow | Opt-in WhatsApp manual opener | No automatic send, number validation |
| 14 | ChatFlow | Approved FAQ and support ticket desk | Knowledge scope and escalation |
| 15 | WebCare | Website incident tracking | Genuine measurement and resolution log |
| 16 | SocialFlow | Content calendar and approvals | Publication evidence and no auto-post |
| 17 | VoiceFlow | Manual call/callback desk | Callback states and urgency routing |

Shared commercial release gates: secure staging, org membership and roles (multi-user collaboration not implemented), credential storage, backup/restore, audit history, support/privacy terms, data retention, capacity/hosting terms, QA and pilot acceptance, merchant setup, and founder approval for actual pricing and paid plans. Start outreach with honest demo invitations, not a claim that production SaaS is already ready. Product work can proceed without PayPal credentials; real payment acceptance remains a separate gate.
