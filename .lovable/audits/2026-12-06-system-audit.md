# Jenvu customer release and system audit

## Verified
- Uploaded EX5 internal version 8.09; 92,306 bytes; SHA256 7697f72d0920306c5f8adaac0e5693141ff127b6ea41e9ccfcb21c5352b66184. Owner confirmed MT5 demo checks in chat. Sandbox cannot independently execute MT5.
- Previous v8.08 customer ZIP archived privately before replacement. Final customer ZIP contains EX5, preset and customer installation guide only; 94,480 bytes; SHA256 3f46b1b7822343b9ad9fc426a4881eb8fe9bbce7e6443ae132c7cec8020762c4. Both private signed fetch and real dashboard Download bot produce identical bytes.
- Homepage View Models targets /models. Both public/dashboard explorers advertise 29 current Lovable text models served by Jenvu. Live workspace discovery returned workspace_models=included and all 29 mapped SDK IDs were present. Full API compatibility catalog and routing remain unchanged.
- 26 public routes, 24 dashboard routes and 16 Ops pages opened. Course showed a transient empty state during initial sequential checks, then loaded successfully in a fresh session; no source change needed.
- Public/dashboard Models searches exclude Qwen/DeepSeek; Claude/GPT searches work on desktop and 390px. Screenshots inspected.
- Pricing all five tiers: keys/RPM/tokens/IPs correct at 1280/390/320px; metric and total/action rows do not overlap.
- Real temporary-account Founding application submitted; Ops approval succeeded; two explicitly non-ID 1px fixtures uploaded and reviewed; status verified then active; Pro trial ends 30 days from verification; wallet and ledger both show one $57.25 founding_trial_grant.
- Test IP created and deleted; different caller IP refused by validator/report with HTTP 200 valid:false. Actual positive broker-IP telemetry was not fabricated.
- Test API key created, renamed, rotated (old key disabled), new key disabled, both deleted. Rotation returns a second same-name row by design; checks scoped to the active row. Delete async/list timing caused initial script assumptions to fail; final UI deletion and list empty checked.
- Fixed two stale Founding Ops credit labels ($10/$25) to current Pro/Elite amounts from foundingCreditFor.
- 771 isolated app tests across 107 files passed, 117 native MQL-source checks passed. Shared mock modules leak in non-isolated Bun runs; use bun test --isolate --parallel=2 --timeout=20000. Routing expectations updated to existing OmniRoute-first and current-model routes, not routing code changes. Final platform build entries clean; reported utils.ts numeric return does not exist in current source.
- Removed temporary ID fixture files, test application/doc rows/plan credit/subscription/admin role. Temporary auth account managed by sandbox session cleanup. Test email audit entries retained as delivery evidence.

## Remaining blocker
notify.jenvu.com is not registered in the current workspace. Founding email sends failed with no_matching_sender; domain tool reports domain not found despite project email setup enabled. Restore the selected sender through Lovable email setup before claiming application/approval notifications arrive. No sender substitution made.

## Not certified
No real payment, promo gift issuance/redemption, customer identity verification, broker trading execution, positive real-IP telemetry, external video playback or paid AI generation was performed. Ops pages were visited but destructive global actions, real customer updates and outbound bulk messages were not exercised. This is a scoped walkthrough and lifecycle audit, not proof every possible option or external service works.
