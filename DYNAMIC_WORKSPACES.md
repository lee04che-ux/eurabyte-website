# Dynamic product workspaces
All 17 product pages and catalogue cards contain real, editable sample inputs and live validation/calculation results. The home page showcases four working examples. Each product workspace has a synthetic three-record starting state, dashboard metrics, filters, table and status-board views, and a date agenda where applicable. Order, quote, receipt, supplier and stock line items can be edited as tables or CSV. Export respects current filters. Samples reset on refresh and must not contain actual customer data.

## Access and limitations
Production gates, subscription APIs, server-side ownership validation and existing pilot limits remain unchanged. Cloud access requires the existing environment configuration, a verified account and active module entitlement. The demo does not send or publish communications, process payments, connect external systems or persist records. The example tax rates and INR figures are sample input units, not tax advice or a currency conversion.

## Review
Open /products, change fields in any card and observe results; open a product for the larger demo. Choose Try app, edit a record, save, filter and switch Table/Board/Agenda. For OrderFlow, change a price to create a mismatch and use the required Draft → Review → Approved sequence. Run `node tests/workspace-ui.cjs` for all example records and preview configuration. Existing `tests/workspace.cjs`, `tests/orderflow.cjs`, `tests/customer-delivery.cjs` and `tests/paypal-sandbox.cjs` cover core logic and mocked integrations.
