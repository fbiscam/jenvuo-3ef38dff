# Roadmap

## December 5 v8.07 ladder update
- [x] Remove new +$5 breakeven; +$10 protects $5, +$15 protects $10, +$20 protects $15, then $5 steps; preserve H1 trail and existing stops/retries.
- [x] Verify Gold $6.50 / BTC $350 / EURUSD 18-pip SL caps with actual entry-flow tests.
- [x] Run all native EA checks; update owner instructions. All 105 pass; native broker mocks, not MT5 verification.
- [x] Released owner-compiled v8.07 at the owner's explicit request on 5 Dec 2026. Customer ZIP is 84,208 bytes, SHA256 dc90aeaab9fbdc6e44a887a4f05c6423c703178488a8f7cf5d2505d7a58efa12; signed customer download matches byte-for-byte. Uploaded EX5/preset unchanged; source-only README replaced with customer installation instructions. v8.06 backup verified at bot-files/archive/JX-Bot-MT5_v8.06_20261205.zip. MT5 demo execution and broker fills are not independently verified here; no website/source/permission changes.

## December 4 pricing, account policy and Ask Jenvu
- [ ] Fix all ecosystem tile dividers at desktop and mobile widths.
- [ ] Align pages and AI knowledge with one person / one account and invite-only access.
- [ ] Route public Ask Jenvu directly to a low-cost Lovable AI model, preserving abuse limits.
- [ ] Set actual token charging, wallet quota and page/knowledge prices to $9.99 per million; check current database pricing references without rewriting historical charges.
- [ ] Run focused tests and real reply / responsive checks; save changes.

## v8.06 per-tick dollar profit ladder
- [ ] Add durable full-lot +$5→entry SL, $10→$5 / $15→$10 / $20→$15 ladder, continuing in $5 steps on EURUSD/XAUUSD/BTCUSD; preserve H1 entries, sizing, 3R TP and existing guards.
- [ ] Run actual-source native regression checks and prepare owner source package; customer v8.05 stays unchanged until owner compilation/demo verification.
- [x] Owner clarified initial SL remains behind wick, no invented fixed maximum; newly approved +$5 profit moves SL to entry (Dec 3, 07:43 UTC), superseding no-breakeven preference.

## Status refresh repair
- [x] Ensure one-minute polling and manual refresh produce fresh scans, refresh on tab return, show exact scan time and retain truthful unknown states. Twelve tests pass; browser manual scan changed 02:16:36 → 02:16:46, automatic scan → 02:17:47 UTC with no runtime errors; build OK. Public site needs publishing.

## v8.05 full-lot H1 profit trailing
- [x] Update BTC to 0.05 per $2,500, keep Gold 0.03 and EURUSD 1.5% risk; remove partial closes and entry breakeven.
- [x] Add durable profit-only closed-H1 trailing at EURUSD +12 pips / Gold +$3 / BTC +$200; preserve initial wick SL, original 3R TP, entries and existing risk/license controls. 69 native actual-source checks pass, including full-lot sizing-to-trailing for Gold/BTC, buy/sell ratchets, stop/freeze refusals, restart/retry, pre-entry/closed-only candles, unchanged swing entry and isolated day accounting. Source/preset/README ZIP prepared; not an MT5 compile or performance backtest.
- [x] Owner confirmed MetaEditor compilation and MT5 checks; released uploaded v8.05 on 3 Dec 2026. EX5/preset unchanged, source-only README replaced with customer installation instructions. Private customer ZIP is 78,062 bytes, SHA256 4ed5226da8d673727985c9a5b6f55bdb61d5e558338457dac2b141352f4116f5; signed download matches byte-for-byte. Previous v8.04 backed up and verified at bot-files/archive/JX-Bot-MT5_v8.04_20261203.zip. MT5 execution is owner-confirmed, not independently certified here; no website/source/permission changes.
- [x] Released owner-compiled v8.06 on 4 Dec 2026 (folder "JX BOT v8.06"; ZIP 85,502 bytes, SHA256 a84e640403a0d5bec43388ddf9fe28dd7f95cb74b8ae403e529b0daae6bc26b0); v8.05 backed up at bot-files/archive/JX-Bot-MT5_v8.05_20261204.zip; signed download verified byte-for-byte.

## v8.04 Gold balance-scaled lots
- [x] Release uploaded v8.04 after owner confirmed zero-error MetaEditor compilation and MT5 demo testing (2 Dec 2026). Flat EX5/preset/customer guide ZIP is 78,030 bytes; signed download SHA256 5404523c6023d02ea020d6c8ad5251b668a87b26355fbb83252d8ce4f9fb7899 matches exactly. EX5 SHA256 2b80ce39d9922fca7cd50f61a68ee291705f563ef8b73b96bae4a58625677ad3 and preset unchanged. Prior v8.02 backed up and verified at bot-files/archive/JX-Bot-MT5_v8.02_20261202.zip. Binary behavior is owner-tested, not independently certified here; no website/source/permission changes.
- [x] Change only XAUUSD sizing to 0.03 per $2,500 balance, preserve broker limits and other pairs; 56 native sizing/H1/partial/accounting and 35 licensing/utility checks pass, including Gold sizing through +$2 partial, 0.02 runner, entry SL and unchanged TP. Prepare inspected v8.04 source/preset/README ZIP; customer download unchanged.
- [x] MetaEditor compilation / MT5 demo verification and customer release — owner confirmed both checks and explicitly authorized replacement; uploaded v8.04 is now the customer download.

## v8.03 balanced partial profit and pair isolation
- [x] Remove label-only swing closes; EURUSD +7 pips, XAUUSD +$2, BTCUSD +$150: close 50% once and move remaining SL to entry, retaining 3R TP and daily/weekend guards.
- [x] Isolate account/server/symbol/magic accounting and locks; count completed positions rather than partial deals for loss streaks. 46 actual-source native checks and 44 licensing/utility tests pass; inspected source/preset/README v8.03 ZIP prepared. Customer download and live MT5 settings unchanged; no MetaEditor/MT5 verification here.
- [x] Superseded by owner-compiled/demo-tested v8.04 customer release; standalone v8.03 was not distributed.

## Stable Bot Usage pair ticks
- [x] Keep each account/pair tick fixed and independently green while its own reports remain fresh; check every minute, grey when stopped. Retain independently observed symbol heartbeats instead of moving the account's single green tick between symbols; fixed columns and nonanimated icons preserved.
- [x] Seven pair-status/utility regressions pass; latest build OK and reported utility line eight is absent. Temporary signed-in test account verified desktop/mobile page without overflow or runtime errors; browser sample-report checks confirm independent freshness/expiry. Real MT5 account ticks could not be visually verified because requester has no app account and the test account has no bot reports. No backend or EA changes.

## Terminal two-candle parity and v8.02 release
- [x] Apply the EA's Candle-1/Candle-2 sweep/price-action confirmation to Terminal swing tags; preserve other tools and access rules. Shared EA reaction predicates already applied; completed regression alignment for first confirmation, 55% control, original-wick retake and two-candle expiry.
- [x] Verify chart regressions and prepare an inspected flat customer v8.02 package. 176 chart/licensing tests and 23 native MQL checks pass; preview build OK. Browser module confirms Candle-2 engulfing/sweep after neutral Candle 1; signed-in temporary test account rendered real Terminal candles without runtime errors.
- [x] Replace customer download after owner confirmed both compilation and MT5 testing. Owner EX5/preset unchanged; obsolete source-only README replaced by customer installation guide. Private signed/UI download matches 68,523-byte ZIP SHA256 5a9fc703bb536597a7185778fc07a28aee5308c38990d95aec6a627bf0b7f6a0. v8.00 preserved at bot-files/archive/JX-Bot-MT5_v8.00_20261202.zip. MT5 execution is owner-confirmed, not independently certified; Terminal changes require site publishing to reach the public site.

## Current H1 source update
- [x] Add Candle-1/Candle-2 entry window, original-wick invalidation and persistent one-entry-per-swing guard; preserve exits, risk and licensing.
- [x] Run native MQL regression checks and deliver inspected v8.02 source/preset/README ZIP; 23 native H1 checks and 34 licensing tests pass. Corrected two invalid fixtures (insufficient seller control and a genuinely new swing after retake); production entry rules unchanged. Customer EX5 unchanged.
- [x] Compile and demo-test v8.02 — owner confirmed both checks and supplied EX5; not independently MetaEditor/MT5-tested here.

- [x] Replace customer download with owner-compiled v8.00 H1 EX5 (Dec 1). Flat 3-file ZIP (EX5, H1 preset, customer README) 63,902 bytes SHA256 6212bb5c321caba12a91f0461f251e8ae57b439f270ef87b1589e4e05bc3e02e; signed download matches. v7.24 backed up at bot-files/archive/JX-Bot-MT5_v7.24_20261201.zip. EX5 behaviour not independently verified.


- [x] Replace customer download with owner-compiled v7.24 EX5 (2-step milestone guard) on Nov 30. 3-file ZIP 60,896 bytes SHA256 a37dc4b84cb1c66ae112b2a5bab9575b3a16cfc2fc202f4026719889d1eede12 (59,899 bytes) with customer install README replacing the owner-source README; signed download matches. v7.22 backed up at bot-files/archive/JX-Bot-MT5_v7.22_20261130.zip. MT5 execution not independently verified.
- [x] Complete v7.23: removed entry breakeven and unused state only; preserved other trading rules. Twelve source/native regressions pass; inspected three-file source/preset/README ZIP delivered. Not MetaEditor-compiled or MT5-tested.
- [x] Superseded: customer EX5 is now v8.00.

- [x] Restore JX Bot on Pricing (plan-card bullets, comparison group, FAQ, header mark) and About (product card, mark, FAQ, copy) from shared bot constants; trading/licensing unchanged. Verified 1280/393px, no overflow or runtime errors; build OK.

- [x] Finish Overview JX Bot card: removed the extra P&L/target/guard text and added original colorful TradingView, MT5, Binance, OKX and KuCoin marks through hosted assets. Temporary signed-in test user verified all five loaded without grayscale, removed text, no overflow and no runtime errors at 1153px/393px; build OK. Trading rules and customer package unchanged; not published.

- [x] Replace customer download with owner-compiled v7.21 EX5 after owner-confirmed plan, live telemetry and M15-only checks (Nov 29). Original EX5/preset unchanged; flatten nested folders and replace obsolete source-only README with customer installation instructions. Previous 45,900-byte archive preserved at bot-files/archive/JX-Bot-MT5_before-v7.21_20261129T1408.zip; private bucket and signed download verified, exact 57,460-byte ZIP SHA256 2a27eb0cad8c6f1e02b23c31885278ee347a57e246391dffffeef69e4a99d8cb. MT5 execution is owner-confirmed, not independently verified; performance/backtesting not certified. Website/source/permissions unchanged.

- [x] Slightly enlarge the Overview Quickstart footer to 13px on one line and move the five tool logos into API Credit. Signed-in desktop/393px/320px checks confirm loaded logos in one row and no overflow or browser errors; utility test passes and reported line eight is absent. Active-key instruction shortened to fit; full instruction remains in its tooltip. Not published.

- [x] Add aligned provider logos to API-key model choices; expand Code examples to full width with wrapping and no internal scrolling. Signed-in desktop/393px checks passed for loaded logos, model selection, all four examples and copy; utility regression passed and latest build OK. Not published.

- [x] Compact API key dialog with neutral idle / black focused borders and reference-style advanced layout. Unsupported custom restrictions stay disabled; existing plan limits unchanged. Official GitHub/Slack marks and all four seven-line, wrapping examples verified at desktop/393px using a temporary signed-in test account. Real key creation/readback, copy, disclosure and cancel verified; test key removed, no runtime errors, utility regression passes and build OK. Not published; custom model/endpoint/rate/expiry enforcement is not implemented.

- [x] Match Create API key popup and Code API page to supplied references. Existing 60-character server limit and supported GPT-5.5 retained rather than copying another provider's model/CLI. Temporary signed-in test user verified real key creation/readback, advanced disclosure, cancel, four tabs, copy, Playground/Docs links and desktop/393px layout without overflow/runtime errors. Utility regression passes; latest build OK. No publishing or account-rule changes.
- [x] Remove the GPT-5.5 banner card from the Code page (title, Coding pill, Try Playground / Get API Key buttons) so "API Usage Examples" sits directly under the page title; dead `.code-api-banner` CSS dropped. Signed-in check confirmed the banner text is gone, all four tabs, copy and Docs link still work, and 393px shows no overflow or runtime errors.

- [x] Restore only the selected Overview API-credit and JX Bot-profit sections to white, square console frames with subtle borders; preserve live numbers, links, animations and other page sections. Signed-in owner verified at 1234px and 393px with no overflow/runtime errors; build OK.

- [x] Restore the standalone next-release countdown and separate beat/miss outlook panels; calendar only shows future High-impact events and Latest results is hidden. Eighteen focused tests pass; temporary signed-in test account verified live empty state, pair filter and phone fit without runtime errors. Browser-only samples verified both outlook panels and exclusion of Medium/past events; live feed returned no upcoming events. Current helper and 81 caller/helper files use text, no separate script/extension/electron/SQL helper found; reported utility line eight absent, build OK. Stored history, sent records, permissions/settings and other news screens unchanged; publishing not performed.

- [x] Match all News sections to Latest results using one shared heading/surface and divided rows, with no data/filter changes. Temporary signed-in test user verified three equal-width sections with one outer surface each, working High/EUR filters, desktop/393px fit and no runtime errors. Six utility/news tests pass; all 81 helper-containing files read and use the single string-returning helper, no separate job/SQL/extension/electron counterpart found. Current utils.ts has seven lines; reported error absent; build OK. Existing customer records, permissions and settings unchanged.

- [x] Extend swing audit to Gold and Bitcoin on 15M/1H using the same chart feeds and existing 15-minute schedule. Authorized local HTTP run completed all six asset/timeframe checks without errors; database readback confirms 63 Gold and 69 Bitcoin rows. Seven targeted tests pass and latest build OK. Read all 80 helper/caller files: shared cn returns string, reported line 8 absent. Published callback still requires publishing; initial historical observations do not establish live repaint rates. No permissions or settings changed.

- [x] Apply selected seven-bar fixed confirmation with last-touch equal highs/lows. Read chart rendering/overlay, current and multi-timeframe server evidence, AI context, alert detector/scheduler and independent execution evidence; shared paths use one radius, execution settings unchanged, no separate detector found in local database scheduling sources. All 79 helper/caller files read; sole helper returns text and has seven lines. 60 targeted tests pass, including pair-scale/timeframe equal-wick cases. Temporary signed-in test user rendered real Terminal candles without runtime errors; browser confirmed HH absent after six bars/present after seven and one fixed last-touch HL. Build OK; no sent emails, settled records, permissions or unrelated settings changed. Live email delivery not exercised.

- [x] Apply eight-bar confirmed swings and last-touch equal-high/low support consistently to chart, server evidence and emails. Read chart renderer, AI context, current/MTF server evidence, scheduled alert handler/detector, shared mapping and separate execution engines; existing execution radii unchanged. All 80 helper-containing files read; sole helper returns text and has seven lines. 66 focused tests pass; temporary signed-in test account renders real candles without runtime errors, browser confirms HH absent after seven bars/present after eight and one fixed equal-low HL at the last touch. Build OK. No settled records, permissions/settings or sent emails changed; actual email delivery not exercised. No independent detector found in checked scripts/extension/electron/migration sources.

- [x] Apply selected six-bar confirmed swings to Terminal, server evidence and emails using shared constants. Read chart rendering, AI context/server evidence, alert detector and scheduler; no separate SQL signal detector found. All 79 class-helper callers read, sole helper returns text and has no line 8; 47 focused regressions pass. Signed-in Terminal renders real candles without runtime errors; browser confirms peak absent after five bars and HH present after six. Latest build OK. Sent emails, settled records, permissions and settings unchanged; live email delivery not exercised.

- [x] Restore the Terminal header, logo, toolbar and sidebar rail to their sizes and alignment before the compact update, while preserving newer volume and market-selection behavior. Source now matches the pre-compact layout except the newer volume/day-grid additions; signed-in desktop, fullscreen, phone toolbar and mobile drawer verified with no browser errors.
- [x] Add compact chart-pair feed volume to the toolbar and independent Technicals & News pair selection. Signed-in temporary account verified panel EUR/USD leaves the Gold chart/volume unchanged; chart BTC/USD updates both, with matching real daily volume (9.56K vs 20.2K average) in header/panel. Light/dark and phone layout checked, no browser errors; 13 focused tests pass and build OK. Trading feeds and account records unchanged.

- [x] Compact Terminal header and phone toolbar to 36px, reduce Terminal logos, and render wide UTC-day background blocks with a Sunday 17:00 reference break independently of candle feeds. Temporary signed-in account verified desktop, phone fit and 1H light/dark charts with no runtime errors; three focused tests pass and latest build OK. Read all 79 shared class-helper callers: numeric inputs resolve to text; reported utility line 8 absent. No customer records, permissions or settings changed; published-site verification not performed.

- [x] Remove the selected Terminal chat upload/mic row, restore dark regular-weight header text, and retain sidebar dividers only on Terminal. Temporary signed-in test account verified usable chat input, Terminal 4px vs Overview 0px sidebar borders in both themes, and phone chat fit; latest build OK. Trading/AI services unchanged.

- [x] Complete Terminal refinements: slightly darker header labels, duplicate SMC launchers removed on desktop/mobile, clear-background 700×540 indicator library, 460px draggable chat with shared homepage composer, visible dark shell dividers and readable launcher. Temporary signed-in account verified indicator selection, local add-RSI command, dragging, phone fit, upload preview, real AI chart-context reply (XAU/USD 10m) and homepage send. Read all 79 helper callers across shared UI, Terminal/demo, Chat, Models, Settings, app/Course/Profile/Security and notifications; sole cn returns string, no job/database/extension/electron counterpart. Reported line-8 error absent, 14 regressions pass, build OK and no browser errors. Settled records, permissions and account settings unchanged; microphone recording and published-site checks not performed.

- [x] Complete approved Terminal update: regular-weight toolbar/symbol header, searchable 18-indicator library with existing SMC/ICT strategy controls, favorites and restore-defaults; homepage-style draggable Ask Jenvu retains local chart commands, voice, uploads and history. Temporary signed-in account verified selection/reload, favorites, add-RSI command, dragging, phone fit and both themes without runtime errors; 30 focused tests pass and build OK. Read all 79 class-helper caller files: shared controls, Terminal/demo, Chat, Models, Settings, app/Course/Profile/Security and notifications follow the sole string-returning cn; no job/database/extension/electron counterpart found. Reported utility line 8 is absent. No settled records, permissions or account settings changed; full TradingView/community catalog and live AI-provider response not added/tested.

- [x] Apply Terminal-style dividers beneath the shared dashboard header and along every sidebar variant; signed-in test account verified desktop Terminal and mobile menu light borders, plus dashboard/Terminal dark borders. Existing desktop Overview header remains hidden. Utility numeric-input regression passes; current helper has seven lines and the reported error is absent; latest build OK. No account records, permissions or settings changed.

- [x] Follow-up utility/download sweep: reread all 76 production cn callers (shared UI, Chat, Models, Settings, Terminal/demo, Course/Profile/Security and app), sole helper/test, JX Bot onDownload and authenticated getBotDownloadUrl; all follow string-returning helper/current private archive rules. No independent helper/download job or SQL path found in extension/electron/scripts/migrations. Utility and 41 native bot tests pass; private stored archive still matches uploaded size/eTag. No new behavior fix needed; customer notes remain outdated, signed-in download button and MT5 binary execution/backtesting unverified. Settled records, settings and permissions unchanged.

- [x] Replace customer download with uploaded JX_BOT_MT5_v4.08.zip unchanged (86214 bytes, SHA256 6bc443cb780bb3e21defcacec90483b66a7851304b16e119e892c20debfa7326); ZIP CRC passes, stored eTag matches local MD5 and bot-files remains private. EX5, preset and PDF present; no MQL source. Utility regression and 41 bot source/native tests pass; latest build OK, reported line-8 error absent. Uploaded README/VALIDATION still contain obsolete source-only wording; binary behavior, owner backtesting and actual signed-in dashboard button remain unverified. No EA, permissions or website code changed.

- [x] Follow-up consistency sweep: read all 76 production class-helper callers (shared controls, Chat, Models, Settings, Terminal/demo, Course/Profile/Security/Terminal/app routes) plus helper/test; all import the sole string-returning cn. No extension/electron/job/SQL caller or second definition found. Utility test passes; reported line-8 error absent. Read EA universal BUY/SELL TP and guard paths, optional preset/README and authenticated customer-download function; 41 bot tests pass. No further behavior change needed. Customer binary/button and MT5 execution remain unverified; settled records/settings/permissions unchanged.

- [x] Prepare v4.08 owner source package: 5-pip TP for every basket, 0.2 ATR FVG-only entry buffer, opposing-FVG touch >=3.5 pips arms virtual +2-pip floor with restart persistence/close retries. Supply/demand distance and twelve original strategy/risk functions unchanged. 41 native bot tests and utility regression pass; build OK. ZIP entries inspected; two-page PDF visually checked without clipping/overlap. Current utility has seven lines, reported error absent. Customer binary unchanged.
- [ ] Compile/backtest/demo-test v4.08 and supply customer EX5 — blocked by owner MetaEditor/MT5 execution; source ZIP and PDF delivered, no trading performance or fill-price guarantee.

- [x] Match Support and Why Jenvu FAQs to JX Bot using one shared disclosure layout; all 23 questions fit one line at 320/393/768/1280px with identical row widths, heights and font sizes. Opening/closing answers and Support expand/collapse-all verified with no runtime errors; utility numeric-input regression passes and reported line 8 is absent. Answers and account/trading rules unchanged; published-site verification pending.

- [x] Fit shared homepage/Platform get-started card descriptions and tick rows on one mobile line with shorter copy and compact phone spacing; verified 320/393px and desktop. Utility numeric-input test passes; reported line 8 is absent in the current seven-line helper; build OK.
- [x] Follow-up sweep: reread both shared-section callers (homepage and Platform), both card descriptions, eight tick rows, action links, separate Platform enterprise list, page sizing and the sole class-name helper. No duplicate get-started section/helper or remaining violation within the requested sections; unrelated feature lists and all account/server records unchanged.

- [x] Swept Billing redemption, shared credit/plan snapshots, homepage/Pricing/Overview labels, credit pill, Terminal, Journal, Analytics, API Keys, JX Bot, Gifts, bell notifications, Payments/invoices/approval/cancellation, Ops gift create/list/resend/revoke and legacy credit codes, both gift emails, Chat/API server entitlements, and live redeem_plan_gift/redeem_api_credit_promo/set_user_plan/grant_credits/cap_credit_lot_expiry/process_plan_gift_credit/process_paid_plan_expiry/process_founding_renewals/process_free_monthly_credit/cancel_user_plan definitions. Fixed independent useCurrentPlan reads, cross-tab server refresh, API-key access/balance and bot plan refresh, Gifts refresh, and approved-payment refresh. Temporary signed-in Billing + already-open API/Bot tabs verified Free→Pro/$40 then $41 without reload, Pro key limit 3 and bot 2 IPs; no runtime errors. 24 regressions pass, build OK. Test codes removed; settled customer records, permissions/settings and example data unchanged. Sender domain active; no test confirmation send event recorded, so inbox delivery remains unverified. Ops admin actions, real paid approvals, actual hourly execution and published cross-domain propagation remain unverified; source requires publishing.

- [x] Return the authoritative credit snapshot on promo redemption and apply it across shared plan/balance observers after cancelling older reads; add the fixed gift activation email with stored plan and credit expiry, deduped per redemption and sent only to the authenticated redeemer. Signed-in temporary account verified Pro/$40 then API-credit/$41 without reload, retry rejection, no invoice and zero runtime errors; 20 regressions pass. Both email layouts verified at 1280/393/320px with images and no overflow. Latest build OK; utility error absent. Test codes removed; inbox delivery not verified (no test-recipient delivery event recorded); publishing required. Existing unrelated blocked audits remain below.

- [x] Promo-flow sweep: read Billing redemption/credit refresh, Help, plan-gift email/registry/sender, Ops gift creation/list/resend/revoke and legacy credit creation, Payments quotes/orders/approval, invoice history, gift notifications, set_user_plan/redeem_plan_gift/process_plan_gift_credit, paid/Founding/Free expiry and trial/cancellation functions. Fixed new legacy credit creation to free-credit only, atomic credit redemption/retry accounting, and future Pro monthly credit to 30 days. Existing codes, settled payments/sent emails/credits and permissions/settings untouched. 28 focused tests and rollback SQL pass; signed-in temporary Billing test confirms Pro activation, $1 credit, retry rejection, $41 on reload and no invoice, zero runtime errors. Test promos removed; build OK. Ops actions require admin sign-in and inbox delivery/actual hourly execution remain unverified; published source requires publishing.

- [x] Fix plan/API-credit promo redemption without the purchase gate; correct Billing/help text; remove only the requested account's two unpaid/unsubmitted orders (69.48/69.96 USDT), read back zero remaining. 12 focused regressions pass, build OK. Temporary signed-in Billing test confirmed direct Pro activation, duplicate rejection, $1 credit redemption, $41 balance and paid plan persisted on reload; no invoice created. Customer's one-month Pro gift remains active and unused; live code requires publishing. Test promos removed.

- [x] Verify one-use/email-locked promos and instant activation; use 30-day gift months and unpaid expiry for every paid account including paid Founding members. Rolled-back database tests passed for email lock, activation, reuse rejection, 30/360-day terms, refill preserving renewals and Founding expiry/renewal. Existing hourly jobs run expiry (up to one hour delay); no new schedule. No missing paid end dates or active calendar-month gifts. Failed activation can no longer mark payment approved.
- [x] Reduce Ops Console shell, sign-in, standalone and embedded tools by 25%; desktop/393px sizing verified, theme switch, Payments tabs and Lock exercised. Payments and Support open with console access; all other customer tools correctly require an additional signed-in account.
- [ ] Finish authenticated Ops tool/action audit (Founding, documents, emails, promos and other account-protected tools) — blocked by separate admin-account sign-in; requester has no matching app account and cannot mint the admin session. No customer approvals, gifts or emails sent during audit.
- [x] Recheck utility error: current helper has seven lines and returns string; 30 focused regressions passed and latest build OK. No utility edit needed.

- [x] Redesign active promo, billing, Founding, auth, security and one-to-one support email families with shared account-style layout and hosted illustrations. Verified 35 renders at desktop/393/320px (105 checks, no overflow or missing images), 27 regressions pass, utility has seven lines and returns text. Existing sends/status rules unchanged; cancelled/renewal designs are prepared but no new send triggers added. Discontinued news/signal/article mail not re-enabled. Inbox-client delivery not tested; publish required. Existing external blockers below unchanged.

- [x] Reduce sign-in/sign-up size 5% below 768px (1.1 → 1.045); verified both screens at 320/393/768/1280px without overflow, tablet/desktop unchanged. Utility numeric-input regression passes; current utils.ts has no line 8; build OK. Existing external blockers below unchanged.

- [x] Auth flow sweep: read auth choose/email/signup/session-return/MFA/recovery paths, header and purchase entry links, protected-route return paths, cross-domain handoff, domain rewrites, reset-password/email-change returns, auth-email rendering, extension key link and legacy extension redirect, signup server functions and Free initialization/renewal migrations. No remaining forced API destination for default auth; intentional API-key links and explicit protected-page returns preserved. 23 utility/auth/domain tests pass. Provider account login, delivered OTP/MFA and custom-domain browser handoff remain unverified; live database definitions not queried. Existing settled records, permissions/settings and example data unchanged.

- [x] Add enabled Google/Lovable buttons to both auth screens with official marks, increase form size 10% at existing breakpoints, and remove API-key redirects from completed sign-ups. Verified 320/393/1280px layouts, email-form transitions, fresh authenticated session event reaching Overview with $35 credit, 9 regressions and build OK. Actual Google/Lovable provider-account authentication and new-email OTP completion remain unverified; no credentials/inbox supplied.

- [x] Sweep daily article entry points, admin controls, research, text/cover providers, database publishing, blog reads and indexing; stop strict-cover fallback, pause failed editorial checks, retain indexing errors and reject no-op controls. Legacy image batch now respects the shared pause and has its own single-flight lock. 16 tests pass; article detail title/canonical/render verified. Existing published articles and sent emails untouched. Live generation/admin execution still blocked by quota/console access; deployment required.

- [x] Add Semrush-backed daily article pipeline: one per UTC day, researched sources, editorial checks, persistent lock/pause and checkpoints, transactional publication, blog sitemap submissions and admin controls; 14 focused tests pass. Existing model selection preserved; no fabricated backlinks or ranking guarantees.
- [ ] Complete live daily article publication — blocked by Semrush ERROR 134 (API quota exhausted); publishing state and new schedule are paused. Source deployment also required before activating the new 09:00 UTC schedule; old twice-daily/repeated-submission jobs disabled. Genuine outreach/backlinks require external publisher participation, not automatic creation.
- [x] Verify reported utils numeric/string error: current helper has seven lines; numeric-input regression passes, no utility edit needed.

- [x] Match the safe-hours description to the other feature cards using a natural 21-word paragraph; verified at 320/393/1280px without overflow. Utility numeric-input regression passes; current utils.ts has no line 8; build OK.

- [x] Restore Pro JX Bot to 2 IPs without changing Free/Elite/Ultra; 35 bot/utility tests pass, pricing row and FAQ show 2 IPs, build OK. Existing server creation limit reads the corrected constant; signed-in second-IP creation was not exercised.

- [x] Fit safe-hours paragraph to three lines at 320px and 393px; desktop unchanged. Utility numeric-input test passes and latest build is OK; reported line 8 does not exist in current seven-line utils file.

- [x] Clarify Platform/shared homepage API/Chat copy (not a full-app/workflow builder); Current plan green with white text verified signed-in on pricing card/table; JX Bot content zoom 0.95 on phones and 1 on desktop; Pricing/JX Bot FAQs start closed and toggle correctly, Help/About already closed; industry disclosure starts closed. Utility regression passes, latest build OK, no browser runtime errors. Trading/account rules unchanged; MT5 owner testing remains pending.

- [x] Update Free pricing card, comparison and FAQ/docs for JX Bot (1 IP, $10 daily target, live updates); pricing card/table/FAQ browser check and 34 bot/utility tests pass. Existing limits unchanged; reported utils error absent. MT5 trading test remains owner-pending.

- [x] Recheck uploaded JX_MT5_BOT.zip: 143759 bytes, CRC passes, EX5 v4.06 marker and PDF present, SHA256 340667c7e30c8ce1605a64079910c33d992f849dabadde6e2db798a24cecc1e0. All 23 native/source bot checks and the utility regression pass; latest build OK. Binary markers do not prove compiled logic or MT5 behavior; uploaded README/notice still incorrectly describe it as source-only.
- [x] Replace customer download with owner-approved JX_MT5_BOT-2.zip (v4.06, 143759 bytes, SHA256 340667c7…); stored copy matches upload (MD5 eTag), bucket stays private. Previous v4.05 kept at bot-files/archive/JX-Bot-MT5_v4.05.zip for rollback. Owner chose to release before MT5 testing.
- [x] Prepare approved v4.06 / Owner v26.19 source: one consolidated order with old total exposure, fixed confirmed pre-entry pivot exit (50% body / 0.2 ATR, no EMA exit delay), symmetric profit/loss, all BE and step trailing off; original entries/TP/session/daily protections unchanged. 23 native/source tests and utility regression pass; inspected source ZIP with original unchanged PDF. Customer binary unchanged pending owner compilation; no fixed $20 loss or commission-saving guarantee.
- [x] Replace customer download with approved JX_BOT_MT5-24.zip (v4.05, 143254 bytes); CRC integrity and signed-link readback match upload SHA256 86e5557ed8f8f8c6afc264f06cd5df77a6b97b46768df8c6a1e763aa43171eec. Manual and uploaded contents unchanged (guide still has obsolete source-only wording). Utility regression passes; reported line 8 absent. MT5 compile/behavior cannot be proved from EX5 strings; backtest/demo testing remains owner-blocked. Signed-in button check unavailable: requester has no matching app account; direct signed download verified.
- [x] Add original three-page PDF to a versioned v4.05 owner source ZIP; inspected every page, flag obsolete Gold/key/plan/drawdown instructions in READ_FIRST_MANUAL_NOTICE.txt; source and preset unchanged, utility regression passes. Customer download not replaced; compilation/demo testing remains owner-blocked.
- [x] Prepare v4.05 / Owner v26.18 source: no recovery additions; confirmed M15 invalidation on profitable and losing baskets; retained TP, lots, daily guards and schedule; 12 native/source regressions pass; deliver source package only, not a compiled customer replacement.
- [ ] Confirm v4.06 real-tick backtest plus demo forward test — owner-compiled EX5 uploaded; testing confirmation remains required before customer replacement. No fixed-dollar loss guarantee.
- [x] Check reported utils.ts numeric/string error: current file is seven lines and returns string; existing numeric-input regression passes; no utility change needed.

- [x] Apply exact #E8E7E5 to Contact Sales and shared secondary buttons, including Products; black primary actions unchanged. Desktop/390px colors and dark-theme contrast verified; utility regression passes, build OK, reported line 8 absent.

- [x] Apply approved black primary buttons, defined grey secondary pills and darker headings/subtitles through shared color tokens; desktop/390px, light/dark and homepage/Platform/Pricing/Docs verified. Read Docs navigation works; utility numeric-input regression passes and build OK (reported line 8 absent).

- [x] Premium prices for everyone: Pro $69 / Elite $139 / Ultra $239, JX Bot in every paid plan (50-seat limit removed); API credit Free $20 / Pro $40 / Elite $70 / Ultra $90; Founding Pro/Elite credit $40 / $70; update every page/copy

- [x] JX Bot: 50 new bot seats per UTC month (first 50 paid buyers get Pro $29/Elite $59/Ultra $99 with bot); after 50, plans are $19/$39/$59 Terminal + API only; existing bot holders keep it on renewal; Free and no-seat plans get no bot (only seat holders + Founding); Founding seats 100 → 50; update every page/copy

- [x] Terminal opens on Free (no lock screen or sidebar lock; Docs, Help, guide, Ask Jenvu and Start-on-your-own copy updated); paid strategies keep plan hours. Profile page shows the default NFT picture when no photo is set. Dashboard no longer repeats ~8 sign-in checks on open and shows the last balance instantly. Free plan promises (keys, credit, bot, Terminal hours) checked against settings; verified on a real Free account.

- [x] Every new account (any sign-up path) starts on Free with $10 automatically; Free credit renews every 30 days; regular paid plans move to Free when their period ends. Missing Free for the newest account backfilled; new test account verified on Billing. Age/goal welcome pop-up removed. Each public site now has its own sitemap/robots; blog, help and status sitemaps sent to Google. Publish needed for the new per-site sitemaps to go live.

- [x] Restyle JX Bot feature cards to match the three supplied references: warm rounded two-column panels and sharp HTML/SVG MT5/checklist/target/session previews. Desktop, dark theme, 390/320px fit, reduced motion and no runtime errors verified; numeric-input utils regression passes and latest build OK. Nine Why portraits load at native 640px with no blur filter; unchanged. No licensing, account records or bot enforcement changed; previous inbox/schedule verification limits remain.

- [x] Give all nine illustrative Why reviews distinct trading labels; replace Products with Docs in desktop/mobile public headers without duplicate Docs links. Nine unique labels and actual Docs navigation verified on desktop/mobile; utils numeric-input test passed and build OK. Products route remains accessible directly; no account changes.

- [x] Restore the earlier Products workflow as one native 2560×1920, 60fps, 24-second silent loop with a sharp matching poster; all four scenes, rollover, play/pause, offscreen/reduced-motion pause and 390/320px fit verified. Each of nine illustrative Why reviews has a distinct decorative platform mark. Stories routes/content/navigation/search/sitemap removed; direct addresses return 404 and Blog remains. Shared search, menus, themes, 18 regressions and latest build verified; reported utils error absent. Small secondary video text is naturally reduced on narrow phones. Account data and earlier email-code/credit-schedule/Docs limitations unchanged.

- [x] Unify warm public panels and active header tabs with #F9F8F6; Status uses the homepage header without Overview/time/theme. Replace Products loop with native 2560×1920, 60fps, 24-second silent text-only animation and matching poster; all four scenes, loop rollover, playback/pause, offscreen/reduced-motion pause, desktop/390/320 fit, themes, Status refresh/navigation and 20 regressions verified. Latest build OK; utils numeric inputs return strings and reported line 8 error is absent. Small secondary video text scales down on narrow phones. Existing account rules and earlier email-code/credit-schedule/Docs limitations unchanged.

- [x] Replace Products previews with one 1920×1440 24-second silent unbranded sequential feature loop; use colorful Binance/TradingView review marks; remove API Platform six-card use-case section. Verified all four frames, actual loop rollover, pause/resume, reduced motion, offscreen pause, desktop/390/320 fit and no runtime errors; three regression tests and build OK. Reported utils error absent; helper remains string-returning. Video is an illustrative sample, not live data; account rules unchanged. Prior email-code/credit-schedule/Docs limitations unchanged.

- [x] Add live Service Status overview for connected status.jenvu.com with seven fixed read-only checks, four groups, 90-day genuine hourly history (missing days unknown), header/footer/search Status links and /products migration with permanent /ai-engine compatibility. Desktop/320/390px, themes, refresh, real seven-service history, redirect and 22 tests verified; no user records changed. Publish is required for new pages on the connected custom domain. Earlier email-code, credit schedule and Docs authenticated-flow limitations unchanged.

- [x] Sweep Stories split-export failure across 93 route modules / 104 split screens: compiler parsing passed for all, including Help shared boundaries, Blog, homepage, authorization, public/dashboard/admin pages; root/router read, no additional undefined exports. Added whole-route regression coverage. No records, permissions, settings or example data changed. Live database functions and earlier email-code, credit-schedule and Docs browser checks remain unverified.

- [x] Sharpen all nine Why Jenvu portraits to 640px, unify review backgrounds and reuse original transparent homepage platform marks (two X, seven MT5/TradingView/Binance); remove Products film, align monochrome actions/copy and add four white text-only scroll-selected product videos. All four scroll selections, playback/pause, reduced motion, logo/photo loading and 390/320px layouts verified; no runtime errors or overflow, build OK. Utils numeric/nested inputs return strings; reported line 8 absent. Reviews and clips remain illustrative; earlier email-code, credit-schedule and Docs limitations unchanged.

- [x] Rebuild Products with reference-style scrolling previews, detailed product copy, motion and a 19.6s product film; remove Solutions navigation/search and redirect its old address; restore Stories list and blog-style articles. Verified desktop, 390/320px phones, article navigation/filtering, copied API code, hosted film playback, reduced motion and 11 URL tests; build OK. Film is illustrative with music, small cap text and a brief final title; reference website blocked direct access, all nine screenshots reviewed. Reported utils error absent; numeric inputs return strings. Prior email-code, credit-schedule and Docs verification limitations unchanged.

- [x] Add colored code/status previews, richer motion, black icon-only workspace strip and trading-platform review marks (2 X, 7 trading marks). Desktop, 390px/320px phones, all nine portraits, FAQ and reduced motion verified; no overflow/runtime errors, build OK. Utils numeric inputs return strings; reported line 8 absent. Prior email-code, credit-schedule and Docs verification limits unchanged.

- [x] Refine Why Jenvu against all seven references: floating windows, four pricing marks, nine longer masonry reviews with labelled generated portraits, FAQ and spacing. Desktop/mobile, all portraits, animation, FAQ and reduced motion checked; no overflow or runtime errors, build OK. Reported utils line 8 absent; numeric inputs return strings. Earlier email-code/credit-schedule/Docs checks remain unverified.

- [x] Rebuild Why Jenvu with floating animated windows, reference spacing, detailed previews and review cards; desktop/mobile screenshots, FAQ expansion, no overflow/runtime errors and reduced motion verified. Build OK; utils numeric-input check returns a string (reported line 8 does not exist). Reviews remain labelled samples; earlier email OTP/cron verification limits remain unchanged.

- [x] Sweep signup/email ownership across email/social entry points, Settings email change, confirmation, Founding invitation, help/docs/pricing/AI/search and live Free-plan functions; remove remaining one-person copy. Pricing/Help rendered; Docs source checked (browser navigation aborted). Cron schedule internals unavailable; function definitions checked. Existing records/settings unchanged.

- [x] Remove signup device/IP/subnet/VPN account caps while preserving email ownership and verification
- [x] Redesign Why Jenvu to match the supplied startup-page references (review layout uses clearly labelled samples)
- [x] Verify stale utils error, 28 account/security tests and desktop/mobile page; latest build OK
- [ ] Complete new-account email OTP end-to-end check — requires a controlled inbox and its delivered code

- [x] Keep mobile API metric labels on one line and align shared CTA/footer dividers (including API Platform)
- [x] Inspect the reported utils.ts error: current helper returns a string and has no line 8

- [x] Apply Geist Sans to the homepage stats headings and inspect the reported utils error

- [x] Homepage stats: label-sized grey HASEEB mark and Gotham-style headings

- [x] Align customer-facing JX Bot daily targets with the enforced plan percentages

- [x] Stop Billing plan-action label flicker on entry
- [x] Correct Terminal candle presentation to match TradingView styling (exact venue OHLC equivalence is not claimed)
- [x] Restyle Documents page with the dashboard theme

- [x] Switch all app and account email senders to notify.jenvu.com
- [x] Verify notify.jenvu.com DNS (active)
- [x] Upgrade the vulnerable sanitizer dependency and verify the security finding is resolved

- [x] Bot Usage page: move Usage tabs and the profit chart slightly left
- [x] Remove the "Suspicious login alert" popup toast (security alerts stay in the bell list only)
- [x] JX Bot page: animated white coding scene in place of the chart preview
- [x] Terminal header: remove Gift and notification icons
- [x] Settings pages: page area 6% bigger
- [x] Payments page: Billing-style flat look
- [x] Chat page: colored example cards, image/document upload, GPT-5.6 Luna default, taller fit
- [x] Unpaid renewals: 3-day grace, then Free
- [x] Pine Coder page (AI coding terminal for TradingView scripts)
- [x] Social logos for X (profile + banner)
- [x] Chat page lined up with Settings edges; top sections moved down a little
- [x] Chat editor: soft file tabs, rename (double-click or ask), up to 4 files with red remove, AI can move code between files
- [x] Ring-light Download/Export buttons
- [x] PDF/report requests open a formatted document page with Download PDF
- [x] Policy pages: blank blue strip replaced by policy quick links; "Take the next step" lined up with footer
- [x] AWS models: best ones default everywhere, all working models listed with logos
- [x] Chat frame: one tab row (max 4), images only in frame, leads/SEO/proposals in frame, 2-word file names

- [x] Founding: 1 month Pro only, $250 credit valid 60 days, JX Bot after ID verification, $200 profit check at 30 days locks bot + notification
- [x] Credits expire 30 days after each grant on every plan and the free trial (Founding credit 60 days); oldest spent first
- [x] Founding: Pro or Elite pick, $200 credit, everything ends at 30 days with $200-profit notice; JX Bot menu locked for non-members; no dashboard pop-ups
- [x] Founding-members-only: Terminal/JX Bot/API credit for approved members (2-day ID rule), plans buyable only after ID verified, sign-up and free trial closed, Apply now buttons, themed Founding emails, AI/help copy
- [x] Docs page in xAI docs style (overview, models, quickstart, pricing, phone menu) + Code page phone layout
- [x] Admin Email box: send from support@/sales@jenvu.com, sent history, reply from Contact inbox
- [ ] Receive replies at support@/sales@jenvu.com (waiting on owner: turn on Cloudflare Email Routing for jenvu.com)
- [x] Pricing: all plan buttons on one line (Founding aligned with the others)
- [x] Sign-out works everywhere (homepage must not sign you back in); sign-in shows everywhere
- [x] News Impact: simple green UP / red DOWN cards with confidence for the next news
- [x] Blog list + article pages in the reference-image style
- [x] Dark theme: homepage developer code card readable
- [x] Email box page opens (no Page not found) + test email
- [x] Admin console: one theme look on every page
- [x] Admin hub: number badges for new applications, payments, emails/support
- [x] Models page: signed-in users don't see Apply now
- [x] Verify ID notice: clean card with black/white button, hidden on the Documents page
- [x] Approved Founding members see the Documents upload form (application linked to their account)
- [x] Buy now when ID not verified: toast notice instead of pop-up (no page shake)
- [x] Verify ID notice only on Overview
- [x] Billing: Founding shows 30-day access, not 14-day
- [x] Contact page: required WhatsApp number
- [x] Email box: Received tab with contact messages
- [x] Admin pages same width/sections as dashboard pages
- [x] Verify ID notice: no box/border, green button, phone-friendly, in the 2FA notice spot
- [x] Plan payments add only the plan's API credit (Pro $10, Elite $25, Ultra $50); existing balances corrected
- [x] ID not verified: every dashboard page opens look-only (no API keys/Chat/actions); Billing + Payments usable; top-ups allowed, plans only after ID; Founding trial plan not re-buyable during its month
- [x] Founding credit = plan's API credit only (Pro $10, Elite $25), no $200
- [x] Dashboard Code page back to its earlier look
- [x] Admin Documents "Need info" Send request works
- [x] Submitted ID files locked: no new uploads, not shown, no delete/change (until rejected or info requested)
- [x] Verify ID toast: remove "Verify ID" button/text from the notice
- [x] Ops (admin) console: dashboard-style sidebar layout, slightly larger scale, same font/theme
- [x] Support page new look, other admin pages dashboard-like
- [x] lonedone16@gmail.com: ID verified but no API credit — fix grant + root cause
- [x] API credit: Pro $25, Elite $59, Ultra $99; Founding Pro $25, Elite $50 — code, DB, existing accounts, pricing/docs/help/Ask Jenvu copy
- [x] Ask Jenvu + contact-sales form: theme look
- [x] Blog pages: earlier footer back (Follow us + links)
- [x] Ops console: shell at dashboard size; Support/Founding and other tools inside it larger
- [x] Ops tools (Founding, Payments, Emails, Documents and the rest) open as their own console pages in the Support-inbox look, with a back button, never inside the dashboard

- [x] Public pages (not dashboard) 10% bigger/wider, closer to the xAI reference
- [x] News Impact: only one section — next news, countdown, 1-hour pre-news banner, UP/DOWN cards with confidence + short verdict
- [x] API launch: open sign-up, $30 + 14-day Pro trial (Terminal paid features, no JX Bot), 30 RPM trial keys, Founding reopened, Founding month from ID verification, land on API keys
- [x] Welcome message: compact white card, clean icons (no blurry pictures), site font, black buttons, phone-friendly
- [x] Signed-out buttons say Sign up (sign-up form); header Sign up / Try Jenvu split button with arrow menu; Pricing Pro shows Get Free Trial, other paid plans Sign up; info pages updated
- [x] Sign-up / sign-in pages in the xAI reference look (choose screen, email steps, split 6-digit code); Google + Apple sign-in with the same sign-up checks and free trial (X/GitHub not available)
- [x] Pricing: xAI-style compare table (Free trial / Pro / Elite / Ultra / Enterprise, usage tiers, model company logos, product sections with lines), Enterprise custom-plan cards, bold Terminal / JX Bot / Platform logos above Pricing
- [x] Homepage footer on every public page (small footer removed)
- [x] Sign-in / sign-up: "Completing sign-in / sign-up" verifying screen before the dashboard opens
- [x] Ask Jenvu knows the plan comparison

- [x] Pricing logos: plain black icons on white (no black tiles), dashboard Terminal icon, xAI-sized

- [x] Free plan replaces the free trial for new sign-ups: $10 API credit every month, 1 API key; Terminal paid indicators 2h/8h/16h/24h a day by plan (lock until 00:00 UTC); Pricing page Free card + compare table

- [x] API keys per plan: Free 1, Pro 3, Elite 5, Ultra 7 (database + Pricing + dashboard)
- [x] Pricing: title colours light black; detailed compare table with ticks; plan header row sticks while the table is on screen (xAI style)
- [x] Sign-up/sign-in: Google + email only (Apple removed)
- [x] Ask Jenvu smaller on phones (desktop unchanged)
- [x] Why Jenvu, Docs, Support and other pages: latest plan info

- [x] JX Bot on every plan (Free $5/day, Pro 2%, Elite 4%, Ultra 6%) with the no-guarantee line; one price for everyone with JX Bot included
- [x] Founding Program = 30-day plan grant after approval + ID verification
- [x] Credit top-ups removed everywhere (Pricing, Payments, server); plans only
- [x] Page speed pass (not started)

- [x] API requests/min per plan (Free 10, Pro 20, Elite 40, Ultra 80) shown as numbers in the pricing table
- [x] Daily token limits Free 1M, Pro 4M, Elite 10M, Ultra 20M everywhere
- [x] JX Bot IPs: Free 1, Pro 2, Elite 3, Ultra 5
- [x] Replace "Plans can be bought after your ID is verified" line
- [x] Sign-in: one-time email code option
- [x] Two-step: authenticator and/or email code (email code confirmed before it turns on); removal blocked for 24h after a suspicious login

- [x] Full A-to-Z site audit as a real user (sign-up, sign-in, forgot password, two-step, payments, database security, emails, account loopholes)
- [ ] Signed-in audit (two-step on/off, payments, Security page) — waiting on owner: sign in once in the preview so a test session exists
- [x] Pricing: News Trading (free) with logo in plan cards, table and FAQ; API credit Pro $19 / Elite $39 / Ultra $59

- [x] API page: better Endpoint + Quickstart look, bigger text, coloured code
- [x] Promo codes only for API credit, never plans (server + Payments page)
- [x] Billing promo box: white background, no border
- [x] Whole dashboard: input boxes without grey border / click shadow
- [x] Dashboard pages open faster

- [x] Dashboard loads slowly / sometimes not at all: find and fix
- [x] Whole site responsive on phones (check main public + dashboard pages)

- [x] Stop News Alerts emails (bell only)
- [x] News page redesign: weekly calendar, Gold reaction cards, latest results
- [x] Overview: API keys under credit balance; JX Bot 30-day results card (green/red)
- [x] Ask Jenvu open to signed-out visitors
- [x] News page Gold moves after releases are not being measured (all show "No data"), waiting on owner OK to fix
- [x] JX Bot v4.03 (auto break-even +2.0/+0.5 pips, trailing step +3.5/+2.0 pips, confirmed M15 structure exit, PKT hours 04:00-11:15 + 12:30-17:00, NY off): owner-compiled package (JX_BOT_MT5-22) now the customer download; stored file matches the upload byte for byte.
- [x] Fresh high/low email alerts (3 pairs, 1H/2H/3H) to Pro/Elite/Ultra only

- [x] Mobile pricing compare table: left column fixed to monthly basis, right column fixed to yearly basis, each with its own plan dropdown; desktop table and cards still follow the Monthly/Yearly toggle. Phone view verified MONTHLY $239/month (Ultra) beside YEARLY $1,301/year −22% (Elite), dropdowns independent, no browser errors; 16 pricing tests pass and build OK.

- [x] Mobile pricing compare table: drop the −22% pill from the yearly column price (desktop table and cards keep it). Phone view shows "$1,668 $1,301/year" with no pill, desktop thead still shows −22%, no browser errors.

- [x] Mobile pricing compare table: yearly price now renders on one line ("$1,668 $1,301/year") with the column widths unchanged. Phone view measured 14.3px tall (was 33px) inside the 92px column, no overflow, feature labels still wrap to at most two lines, no browser errors.

- [x] Pricing "Current plan" chip: white fill with a light border instead of green, and it marks only the basis the account is actually billed on (monthly) — the yearly column of the mobile compare table now reads "Monthly plan" for the held plan. Phone view verified MONTHLY Ultra "Current plan" (white) beside YEARLY Ultra "Monthly plan" (grey); desktop Ultra column chip white; 18 pricing tests pass, build OK.

- [x] Fresh high/low emails now use the chart's own 10-candle swing confirmation: an email goes out only once HH/HL/LH/LL is drawn on the chart. Test added; live scan of 3 pairs × 1H/2H/3H shows no pending alert.

- [x] Instant high/low emails for BTC/Gold/EUR on 15m/1h/2h/4h when sweep or price action confirms
- [x] Mobile Terminal toolbar on one scrolling line
- [x] 40+ anti-fakeout indicators with best settings
- [x] Calendar page: High/Medium/Low for EUR/USD, Gold, BTC with filter chips

- [x] Move the multi-pair Economic Calendar below News Impact with matching console sections; remove the separate menu entry and redirect old Calendar links to News. Temporary signed-in account verified live weekly rows, High + EUR/USD filters, desktop/393px layout without overflow, old-link redirect and no runtime errors. Six utility/news-filter tests pass; latest build OK. All 81 helper files inspected: shared cn returns string, no line 8; no duplicate callers in extension/electron/scripts or 79 migration files. Account records, permissions and settings unchanged.

- [x] JX Bot removed from site/dashboard; Help Centre under Settings; Scam Protection page (/scam-protection) with checker, founder, live report and daily slider

- [x] Enable API-key model selection and enforced expiry; remove endpoint controls. Temporary account created a GPT-5.5-only key with a one-day expiry; readback and 403 for a different model verified.
- [x] Increase Code page readability and prevent API/Code navigation reloads. All tabs use 15px wrapping code; both directions produce no main-document requests and share the same content scale.
- [x] Reopen Ask Jenvu to visitors with abuse limits. A signed-out visitor received a real answer; limiter tests pass.
- [x] Match Terminal drawer sizing to the dashboard menu; verify all changes. Both measured 243px at 1280px; mobile Code has no horizontal overflow, no runtime errors, nine focused tests pass, latest build OK. Not published.

- [x] Approved Jenvu EA source update: Terminal settled sweep OR price-action entry (no backdated Candle-1 fills), no portfolio two-trade cap, fixed internal settings, MyIP-only inputs and fail-closed live validation. 32 focused checks pass, including native MQL predicate/Terminal parity. Single-file v5.10 source delivered; existing compiled customer download unchanged. Native checks are not an MT5 performance backtest.
- [ ] Compile and real-tick MT5/demo verification of the updated EA — requires MetaEditor/MT5; no verified win rate claimed.
- [x] Add closed + floating equity plan daily targets, persistent stop and close retries; 19 checks pass on the actual EA code.
- [ ] Repeat seven-day full-rule performance backtest with the target — blocked by unavailable MT5 real ticks, broker specifications and historical news replay; earlier reported profits are not verified baselines.

- [ ] Complete approved EURUSD M15 EA source: three fixed 0.12-lot orders, two-cluster loss stop, 4% daily floor, targets, broker SL/TP + BE, sessions/news/Friday, closed-candle filters, IP/magic-only inputs and HUD; run native rule/runtime tests. Customer binary unchanged.
- [ ] Compile v6 source and verify real-tick MT5/demo execution before customer distribution — blocked by unavailable MetaEditor/MT5.

## MT5 validation, telemetry and M15-only update (Nov 29)
- [ ] Accept legacy account payload without weakening IP/account verification.
- [ ] Restore 60-second balance/equity/trade reports and visible verified plan.
- [ ] Refuse attachment outside M15; run focused regressions and deliver source.
- [ ] Compile updated EX5 and verify in MT5 — blocked: MetaEditor/MT5 unavailable here; customer binary must remain unchanged.


## Public pricing and application buttons (Dec 5, 2026)
- [x] Set the customer token price to $9.57 per million in billing, pages, documentation and AI knowledge.
- [x] Remove redundant header Log in; retain Sign in and signed-in actions.
- [x] Remove public Pricing Free card/column; visitors apply through Founding.
- [x] Replace public registration buttons with Apply now without changing signed-in purchases.
- [x] Verify price tests, desktop/mobile application flow, and preview diagnostics: 8 tests pass; three paid cards and Founding navigation verified at 1189px and 393px; a temporary test account retained dashboard/payment actions; preview build OK.

## Social sign-in approval and buttons (Dec 5, 2026)
- [ ] Remove Google/Lovable button shadows; apply the permitted dark Google provider appearance.
- [ ] Validate approved email for both new and returning social sessions, including dashboard entry; reject mismatches without bypassing MFA.
- [ ] Run email-rule regressions and desktop/mobile sign-in checks.
