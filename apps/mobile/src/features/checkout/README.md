# Checkout

Own checkout screens and API orchestration. The existing backend remains the
authority for prices, stock, serviceable pincodes, shipping and payment creation.
Add authenticated HTTP endpoints around its services before wiring mobile
mutations. Never embed payment secrets, trust client totals or automatically
retry payment creation without server-side idempotency.
