# JX V4.09 customer release
- [x] Online Friday/holiday-eve extra pause disabled; Gold daily 00–06 and 12–15 PKT pauses preserved, with boundary regression coverage. No customer binary changed.
- [x] Owner-returned EX5 (78,006 bytes) packaged unchanged with updated four-page XVF white-theme guide; all PDF pages visually checked.
- [x] Previous customer release privately archived; new dated private ZIP uploaded and byte-verified. Browser signed download returned exact new ZIP with correct name; access rules unchanged.
- [x] Bot hints and Bot Usage lead shortened to one-line presentation; clean dash.jenvu.com/botlist address maps to existing guarded page, old links preserved and regression-tested.
- [x] Pricing, Docs, Help/Support and Ask Jenvu updated for current receiver and download; desktop/mobile public pages checked.
- [x] Current and legacy 30-day archive rows separated; report and per-trade CSV delivered with fixed-lot/risk-scaled assumptions. Previous mixed-version performance claim corrected. No archive records changed.
- [x] 92 distinct focused TS tests and 5 native MQL checks pass; latest build OK, utils.ts error not present.
- [ ] Full signed-in real Bot/Usage screens and actual customer button need an app-approved preview session: temporary test account was redirected to sign-in. No guard bypassed; private signed download checked separately.
- [ ] Actual uploaded EX5 broker/tick backtest needs MT5 Strategy Tester plus historical Terminal responses and broker tick data; archive estimate is not an EX5 backtest.

# JX V4.09 daily loss guard
- [x] Persistent 4.8% UTC daily local equity guard and remaining-risk entry cap added; seven receiver native checks cover scaling, recovery/restart, rollover, close retries and manual-position isolation.
- [x] Account/license-isolated server daily lock and state/claim enforcement checked; missing/stale reports refuse entries and emergency closes remain available. Cloud table RLS and service-only recorder confirmed.
- [x] All 184 TypeScript test files and 132 native tests pass. Owner source delivered in dated folder with unchanged JX V4.09.mq5 / JX_V4.09.zip names; compiled customer EX5 untouched.
- [ ] Customer compiled update and real funded-broker test wait for owner MetaEditor compile/demo.

# System working checks (Jan 2)
- [x] Public Bot and desktop/mobile Pricing FAQ exercised; sign-in invalid-email step and malformed receiver state/claim/report requests exercised. Invalid payloads now return 400, not a service/license error. Latest build OK.
- [x] Obsolete bot-retired test updated to the owner-approved restored distribution rule; product entitlement gates unchanged.
- [ ] Full signed-in Bot/Usage/API/Billing/Settings/Security/Chat/Terminal browser flows wait for an app-approved preview session. Temporary test session restores but app redirects it to sign-in; no access checks bypassed.
- [ ] Real payments, email delivery and MT5 funded execution were not exercised; approval/payment evidence, recipient access and owner compiled/demo EX5 required respectively.
