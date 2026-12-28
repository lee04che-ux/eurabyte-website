# Sandbox webhook QA

Registered a sandbox-only PayPal webhook for the isolated Supabase Edge Function `paypal-sandbox-qa`. Payment-completed and cancellation simulator notifications were delivered and independently cryptographically verified with HTTP 200. Mock signatures use WEBHOOK_ID; real sandbox signatures use the registered webhook ID. The function intentionally never activates workspaces, stores customer data, or makes charges. The test build flag is disabled. Production requires separately registered live webhook and buyer-approved transaction test.
