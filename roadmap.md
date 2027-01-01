# Current JX V4.09 update
- [x] Updated protocol-2 receiver requests fresh state every second, double-confirms entry/structural exits, removes user lot override and feed-SL close/stop hints; broker RR ladder retained.
- [x] Admin-only online lot/risk/confirmation/fresh-entry-window and Friday/holiday-eve timing settings; global and individual pause/resume/emergency-close commands. Existing Terminal daily/news/weekly-open rules remain.
- [x] Friday/verified dated Gold holiday-eve 21:00–03:00 PKT entry pause; existing positions keep protection.
- [x] Bot Usage selected account/date charts and trade history, 7/9/30 days, previous month/custom month/year calendar, eligible-only delete icon; owner-scoped SQL aggregates and durable existing trades.
- [x] Pricing (both availability sections), public Bot, Docs, Support, Help and Ask Jenvu bot information updated; current $199/$47 terms unchanged.
- [x] 87 focused rule tests and 5 actual-MQL native broker-mock checks pass; fresh build OK. Shared calendar and public Pricing/Help/Bot checked at 1280/390px. Temporary QA route removed.
- [x] Updated owner MQ5 and checked source ZIP delivered in Files; customer EX5/archive unchanged.
- [ ] Owner compiles/demo-tests protocol-2 MQ5 in MT5 and returns EX5 before customer archive replacement. Native checks are not a MetaEditor compile or real broker test.
- [ ] Full signed-in real Bot/Ops screens require an app-approved session: temporary test account initially opened Bot Usage and changed to nine days, then app session guard redirected to login. No guard bypassed. Shared calendar checked separately.
