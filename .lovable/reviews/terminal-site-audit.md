# Terminal aur site audit — 28 December 2026

## Complete updates

1. Chart interval popup: reference-style title, search/edit control aur four-column Minutes/Hours/Days pills. Sirf asli supported intervals; Seconds, Ticks, Ranges aur unsupported weekly/monthly buttons nahi.
2. Grid icon: refined animated corner/grid design; existing browser-saved on/off behavior aur candle/trade rules unchanged.
3. Pricing, Tools Guide aur Help: retired strategies aur purane Free/Pro/Elite daily-hours claims current Ultra presentation se match kiye. Fresh FVG optional indicator rehta hai.
4. BTC: purani Gold/EUR-only availability branch removed. Actual BTC PA/Sweep entries pehle se enabled thin; koi nayi strategy ya risk rule add nahi hua.
5. Purana plan test: fixed future expiry ke saath valid paid access test; missing/expired expiry ke liye access-denial test. Product access unchanged.
6. Help aur Download: main-content landmark added, appearance unchanged.

## Verified coverage

- 168 isolated test files: 1,304 tests pass, zero failed files. Chart regression tests include all three markets and supported strategy intervals.
- 29 public pages at desktop-light and phone-dark: 58 rendering checks, no captured page errors or horizontal overflow.
- Home, About, Platform, Pricing, Models, Products, Contact, Founding, Privacy, Terms, Refund, Cancellation, Disclaimer, Docs, Help, Insights, Killzones, Scam Check, Scam Tool, Scam Protection, LLM, Development, Download, Founder, Search, Auth, Ops login, Status and Signals.
- Eight footer links on both sizes: Platform, Docs, Models, Pricing, Contact, Help, Terms and Signals navigate successfully.
- Unauthenticated chat API and Terminal email-job requests return 401; no AI or email job runs from those checks.
- Actual shared interval menu, icon and ChartCanvas exercised on a temporary isolated QA screen with illustrative candles, in both themes at 1280px and 390px. All 14 interval selections, search, unsupported-query feedback, search reset, selected contrast, focus/Escape and grid hide/show pass. Temporary QA route removed.

## Not verified

- Linked detailed Help/Docs articles contain additional old plan/access text; their copy update is awaiting the owner's answer. The completed Pricing/Tools Guide/Help FAQ updates do not claim to have corrected every detailed article yet.
- Disposable CLI sign-in restored successfully but the app redirects it to login. Live signed-in Terminal, dashboard and locked Ops pages/actions were not exercised. No sign-in guard or account permission was weakened.
- Illustrative QA candles do not prove live feed behavior, profitability, all pair/timeframe loading or broker execution.
- Real payments, real AI completions, delivered inbox messages and physical speaker audibility were not tested.
- Published deployment and custom-domain sign-in were not tested; updates require publishing.

This is a scoped, evidence-based audit, not a guarantee that every possible flow is bug-free.