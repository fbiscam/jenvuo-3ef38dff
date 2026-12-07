# Roadmap

## Current Swing Break entry and TP1
- [x] Body-break entry and immediate opposing live-swing TP1; SL, TP2 and MT5 bot unchanged.
- [x] 32 focused chart tests pass, including forming-low TP1 integration; platform build OK; test-account XAU/USD 15M chart loaded. Browser live-target transition not verified: Swing Break switch did not remain enabled; one run emitted "Object is disposed". Reported utils error absent in current seven-line file.

## Current Gold chart stability
- [x] Stabilize refreshed closed candles and forming extrema; align swing labels to the same history.
- [x] 26 candle/swing regression tests pass; temporary-account H1 Terminal stayed stable through two real refreshes; platform build OK. Reported utils error absent in current source. Broker-identical OHLC and a full candle rollover were not browser-tested.

## Phase 1 — v8.08 bot and remote controls
- [x] Finish BTC weekend schedule, percentage targets, market/server HUD and outage-safe owned-position management.
- [x] Finish Ops global halt/close, per-license pause/close and bounded risk/news settings.
- [x] Verify native EA logic, remote-control rules, API refusals and admin UI; deliver inspected source/preset/guide ZIP. 118 native checks + 45 TypeScript tests passed; browser controls tested with synthetic responses, real locked access/API refusals checked.
- [x] Verify owner-compiled v8.08 package, archive v8.07 and release private customer ZIP; signed download hash verified.
- [ ] Owner MT5 demo/broker execution checks (cannot exercise MT5 here).

## Phase 2 and Phase 3 — approved Dec 6
- [x] Five monthly funded tiers, 10% API credits, matching payments/licenses and tier selector.
- [x] Daily caps 1%, 1.5%, 2%, 2%, 2% in tier order.
- [x] Current workspace model catalog with existing official provider logos and accurate surface labels.
- [x] Refresh stale public FAQs/headings/descriptions with equal word counts.
- [x] Verify pricing, public FAQs, signed-in payments and current text Chat; 39 public text replacements match original word counts.
- [x] Connect 29 current text models through the SDK; OpenAI/Claude/Gemini live streams and signed-in GPT-6 Luna billing checked; legacy routing retained.
- [x] Build/typecheck entries clean; 167 related tests passed; signed-in image guard and native text streams checked.


## Deferred media scope
Actual-token image/audio generation with prepaid wallet reservation is not implemented. Current unmetered images are paused; video/audio generation controls are not part of this catalog release.
- [x] Non-token media policy: Owner chose $9.57 per 1M actual tokens and confirmed non-token models stay disabled. Existing unmetered images are paused pending a verified wallet-reservation/settlement delivery design; no media model is advertised as a text API ID.

## Current pricing update
- [x] Replace squeezed cards with monochrome account configurator, ranges through $400K.
- [x] Change all paid API allocations to 25%, including live plan configuration and matching copy.
- [x] Verify tier boundaries, credit grants, desktop/mobile selector and reported error; 87 tests pass, browser selector/FAQ/reload/CTA checked, live allocations match 25%, builds clean.

## Current limits and details update
- [x] Upgrade paid keys/RPM/daily tokens and Premium/VIP MT5 slots; live key limits verified, copy synchronized.
- [x] Merge summary into plan details, hide displayed SL distance caps (EA caps unchanged), single-line rows.
- [x] 81 related tests pass; desktop/390px/320px all tiers, metrics, integrated action and no overlap checked; latest builds clean, utils error absent.

## Pricing alignment, promos and Founding values
- [x] Align desktop details card with the left stack; browser checked at 1280/390/320px, all five tiers and concise rows.
- [x] Synchronize all-tier promo console/perks, Hub/Billing copy and Pro/Elite Founding retail values; live table/RPC already accepts all five tiers.
- [x] 193 related tests and 118 native EA checks pass; latest builds clean. Real test-account Billing checked; admin selection UI checked with synthetic responses, visitor lock checked live. No real code creation/redemption, email, payment or MT5 execution performed.

## Approved clean bot and UI update
- [x] v8.09: remove external news/freshness and admin commands; retain MT5 calendar, license/risk protection and single colored status; deliver source only.
- [x] Remove duplicate WorkspaceModels displays from both explorers.
- [x] Match Add IP modal to Create API Key without advanced settings; restore six description word counts.
- [x] 117 native bot checks and 71 related app tests passed; test-account desktop/mobile dialog and both model searches checked; build clean. Reported utils error absent.
- [x] Owner confirmed uploaded v8.09 demo checks; customer release completed and real dashboard download verified.

## Customer release, Models and system audit
- [x] Inspected uploaded v8.09, archived v8.08, released customer EX5/preset/guide; signed and dashboard bytes match.
- [x] Homepage View Models link and 29-model Lovable/Jenvu intersection on both pages; desktop/mobile searches checked.
- [x] Test-account public/dashboard/Ops walkthrough; Founding application → approval → test document verification → 30-day Pro/$57.25 grant → IP/download; API key lifecycle tested; test data cleaned.
- [x] Fixed stale Ops credit labels and stale routing test expectations; 771 isolated app tests and 117 source checks pass, platform build clean. Report: .lovable/audits/2026-12-06-system-audit.md.
- [x] notify.jenvu.com restored and active. Dec 6 follow-up found support@jenvu.com suppressed (unreachable_mx); recipient delivery remains unverified.

## Current bot attach, promo and Models update
- [x] v8.10 source: transient license retries, forced attach check, trimmed MyIP; service errors no longer masquerade as missing IP. Inline status + top-right badge and short properties heading.
- [x] Customer title and signed filename match released v8.09; actual dashboard ZIP download matches prior SHA256 and 94,480 bytes.
- [x] FIRST30 first-purchase 30% and CYBERMONDAY20 event 20%, service-only atomic claims, full plan credit retained, public/payment copy controls; event Dec 6 06:56–Dec 13 06:56 UTC.
- [x] Feature Fable 5.1 on both Models pages, centered public provider cards, removed Long context comparison.
- [x] 143 app tests + 125 native EA checks pass; live test-account quotes/invalid code, desktop/mobile layouts, actual download and rollback-only DB promo claim checks pass. Source ZIP delivered; latest platform build clean.
- [x] Owner-confirmed v8.10 demo; compiled binary released privately and dashboard download/title/hash verified.
- Real broker execution and real paid transaction approval were not exercised. Preview emitted pre-hydration input-style warnings; no page errors in checked flows.

## Customer v8.10, compact offers and email audit
- [x] Inspected compiled v8.10, archived v8.09 privately, owner confirmed demo; actual dashboard ZIP/title/hash verified.
- [x] Pricing compact white codes/expiry strip sits below included features; copy controls and 1280/390/320 widths checked.
- [x] Temporary-account application → approval → non-ID fixtures → verified/active 30-day Pro/$57.25 credit; regular-user Elite promo quotes/invalid-code lock/unpaid order and IP/download checked; no real payment submitted. Disposable data/files cleaned.
- [x] 83 app tests, 125 native EA tests and platform build pass; findings in .lovable/audits/2026-12-06-v810-email-audit.md.
- [ ] Confirm real recipient email send: awaits a working test email address; support@jenvu.com is suppressed as unreachable_mx. Actual mailbox receipt and real paid approval remain unverified.
