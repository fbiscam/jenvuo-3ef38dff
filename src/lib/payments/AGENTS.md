# Payment safety

- Approve/reject through service-only atomic RPCs that lock the order and commit all benefits with its final decision, preventing duplicate renewals and credit.
- submission.server.ts conditionally claims each transaction hash; delayed results must match both hash and verifying status, so final decisions cannot be overwritten.

- Plan orders store `quoted_plan_price` and recorded API credit; approval grants exact credit without calling balance-capping `set_user_plan`, preserves same-plan paid time and never doubles retries. Why: catalog changes and existing wallet balances must not alter a paid order’s benefits.
