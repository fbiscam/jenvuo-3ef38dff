# Payment safety

- Approve/reject through service-only atomic RPCs that lock the order and commit all benefits with its final decision, preventing duplicate renewals and credit.
- submission.server.ts conditionally claims each transaction hash; delayed results must match both hash and verifying status, so final decisions cannot be overwritten.
