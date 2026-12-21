## Dec 20 — Latest login and dashboard correction
- [x] Restore sharp login buttons and visible field corners, with shaded email fields and visible borders; preserve borderless outer sections and sign-in behavior.
- [x] Extend square dashboard section styling to welcome panels; preserve shaded backgrounds and homepage font.
- [x] Login email/password steps pass at 390px/1280px in light/dark: square controls, visible field borders, shaded email and borderless outer layout. Signed-in Home/API/Billing pass square sections, shaded backgrounds and matching XVF menu/page font; prior summary-panel change verified. Latest build OK. Actual sign-in submission remains unchanged and untested.

## Dec 20 — Login and dashboard presentation
- [x] Restore borderless login sections and original rounded controls; retain rocket photo and homepage font.
- [x] Match dashboard sidebar font to homepage and restore shaded dashboard-only panels.
- [x] Browser confirms borderless login, restored rounded controls, matching dashboard/sidebar font and shaded dashboard panels; latest code check passes. Sign-in submission unchanged and not exercised.

## Dec 20 — Dropdown and mobile heading
- [x] Restore a prominent 30–32px mobile heading and 16px two-line description, preserving desktop text.
- [x] Keep the Contact Request Type dropdown non-modal without changing form submission.
- [x] Browser checks pass at 320/360/390/430/639/1280px, with desktop/phone dropdown stability, selection, keyboard dismissal and focus restoration; latest build OK. Real form delivery remains untested and unchanged.

## Dec 19 — Public page consistency
- [ ] Fix inverted-action and hovered-card text contrast across public pages, including Pricing.
- [ ] Keep Contact dropdown layout stable and move Search left of Contact Sales.
- [ ] Redesign Support, Blog, Status, Models, Killzones and Docs with shared framed sections and decorative motion; preserve existing functionality.
- [ ] Verify desktop/phone themes, dropdown interaction, page controls and latest code checks.

## Dec 19 — Section frames and form finish
- [x] Close homepage and About/Platform/Pricing grid frames; leave Start your desk open.
- [x] Align public header, position Search/profile and fit mobile headline/subtitle into two lines.
- [x] Restore original login rocket photo.
- [x] Apply source Contact Sales two-column layout and matching closed Founding presentation, preserving existing form delivery and eligibility.
- [x] Desktop/phone checks pass, including five mobile widths, temporary-account header/menu, form validation, original image loading and 16 regressions. Latest build OK. Real contact submission/email delivery was not exercised; the handler is unchanged.

## Dec 19 — Unified finish and single plan
- [x] Logo-only stable public menu; white dark-theme text and XVF throughout.
- [x] Three fixed homepage posts and source-matched Jenvu footer.
- [x] Animated rocket login, themed forms and dashboard sections.
- [x] One $199 plan, $47 API credit, 24/7 indicators; aligned checkout and safe legacy approval.
- [x] 402 tests; desktop/phone, saved white theme, reduced-motion, signed-in menu/dashboard/Terminal checks; latest build OK.
- [x] Transactional payment regressions: legacy quotes, exact credit, balance preservation, first period, switch, trial, early renewal and duplicate safety; all rolled back.
- Independent review unavailable: the review tool was removed. Google sign-in and real payment transfer were not submitted.

# Roadmap

## SpaceXsi public design transfer — Dec 19
- [x] Rebuilt the homepage with uploaded XVF typography, dotted graphics, bordered sections, real Jenvu products/models and pinned articles; no external market feed or source-company claims.
- [x] Combined Enterprise/Government-inspired sections into About and rebuilt /platform with supported model IDs, the real endpoint, key controls, usage and support facts.
- [x] Applied shared source-inspired header, footer, typography and section styling across public pages, including the Products hero and plain legal layout. Dashboard, Terminal, auth and payment logic unchanged; signed-out public actions now sign in rather than open closed Founding applications.
- [x] Desktop/phone light/dark, reduced motion, navigation, metadata, canvas pixels and overflow checks pass across Home, About, Platform, Models, Products, Pricing, Help and Privacy. 22 routing/model/Terminal regressions pass; latest build OK.

## Clean Terminal defaults — Dec 19
- [x] Default new/reset charts to 30M with zero technical indicators and only High/Low, BOS/CHoCH, Price Action and Fresh sweep; hide default swing FVG boxes while retaining legacy saved setups.
- [x] Shorten the PA/Sweep hint on desktop and phones; preserve Entry, Candle-2 SL, TP and confirmation logic. Delay settings writes until saved preferences hydrate.
- [x] 292 chart tests pass. Temporary-account desktop/phone checks verify fresh defaults, no FVG text, compact one-line hint, no overflow, saved 1H/EMA reload and full Restore defaults; latest build OK.

## Clean chart restore — Dec 19
- [x] Restore pre-retention swing display; remove resurrected historical tags and extra tracking endpoints, preserving strict confirmation and Candle-2 SL.
- [x] 290 chart tests pass; latest code check OK. Temporary-account 30M chart and reload verified: clean LH/HL sequence, SELL Entry 3649.89 / Candle-2 SL 3661.27. No natural trading execution or email delivery checked.

## Homepage restore — Dec 19
- [x] Restore previous centered homepage and Latest news only; preserve Terminal and every other page.
- [x] Desktop/phone browser checks pass: centered heading, Latest news, pause/play controls and no horizontal overflow. Latest build OK; reported utils error absent from current code.

## Current — Dec 19
- [x] Reported utils type error is absent in current code; newest build OK.
- [x] Retain confirmed PA/Sweep signals through historical merges and cold reconstruction; follow provisional wick endpoints without modifying Entry/Candle-2 SL or causing exits.
- [x] Approved white/black particle homepage and animated Shipping the frontier product cards; preserved width, Google Sans Flex and rounded controls. Uses real product descriptions instead of an invented Jenvu 4.7 release.
- [x] 293 chart tests pass. Homepage desktop/phone light/dark, pause controls and reduced motion pass. Temporary-account Terminal 30M opens; controlled SELL Entry 3697.50 / SL 3700.50, closed reversal exit, hidden old levels and moving LL to 3688 pass. Independent review clean. Natural market performance and email delivery not tested.

## One-candle fast exit — Dec 18
- [x] Add closed one-candle opposite-turn exit, provisional turn label and automatic level hiding; retain entry/SL and new-swing confirmation.
- [x] 285 chart tests pass: mirrored rules across 30M/45M/1H/4H, stop precedence, weak next-entry rejection and strong confirmation restoration. Signed-in controlled 30M browser verifies SELL Entry/Candle-2 SL, closed reversal exit, three beeps, hidden levels and next confirmed BUY restoring Entry/SL without repeated sound. Latest build OK; natural market execution and email delivery not exercised. Browser candles used a non-streaming provider to isolate the flow; mixing simulated future candles with current live Gate ticks produced a chart rollover error, so that combination is not verified.

## Confirmation entry and compact offline notice — Dec 18
- [x] Freeze SELL SL at the next candle High and BUY SL at its Low; shorten the offline warning and remove duplicate exit notice.
- [x] 273 chart tests pass; signed-in desktop/phone offline/reconnect and controlled 30M SELL Entry 3697.50 / Candle 2 SL 3700.50 verified. Latest build OK; natural market exits and email delivery not exercised.

## Stricter PA/Sweep confirmation — Dec 17
- [x] Apply stricter closed reaction filters consistently on 30M, 45M, 1H and 4H, keeping trade overlays removed.
- [x] 266 chart tests pass including strong/weak, delayed/forming and mirrored evidence on all four intervals; signed-in Terminal timeframe/menu checks pass. Live candle loading was not part of this check; newest build OK.

## Complete next-candle swing confirmation — Dec 17
- [x] Keep strict closed one/two-candle PA/Sweep evidence and show its High/Low without the ten-candle display wait; filter short pauses separately.
- [x] Regression checks and signed-in 30M Terminal screen pass; code checks report build OK.
- [x] Removed Swing strategy option and chart Entry/SL/TP/exit cue; retained High/Low and PA/Sweep verified by tests and signed-in Terminal menu checks.

## Restore original public presentation — Dec 17
- [x] Remove new particle-wave top section and restore the previous centered headline and rounded API/docs actions.
- [x] Remove global sharp-corner and typography overrides; retain Google Sans Flex, existing dashboard square-card rules and all strategy logic.
- [x] Desktop/phone light/dark homepage checks pass: original centered heading, rounded API/docs actions, no particle-wave section, Google Sans Flex, pause/resume and no overflow. Docs navigation and Pricing rounded contact action pass; no page errors. Latest build OK; reported utils error absent.

## Frontier homepage and complete sharp surfaces — Dec 17
- [x] Replace centered top section with reference-inspired left layout, right-to-left colored particle ribbon, real model-family strip and actual Jenvu links; no invented model release or customer claims.
- [x] Strengthen square-corner coverage for public/dashboard/PWA blocks and photos; keep circular identities and functional switches. Keep Geist throughout and monospace code unchanged.
- [x] Desktop/phone light/dark screenshots, animated frames, pause/resume and static reduced motion pass. All 23 checked public pages and 10 temporary-account dashboard pages pass square-panel/Geist/width checks; business/model links navigate; no page errors and latest build OK. Exact proprietary reference font remains unidentified; Geist is an approximation. This is a presentation change, not a new swing-strategy change.

## Reference look and responsive swings — Dec 17
- [x] Reference-like Geist typography and square buttons, cards and sections site-wide; preserve logos/avatars/switches.
- [x] Early latest LH/HL and pivot-aligned closed PA/Sweep evidence; preserve entry/SL, confirmed risk handling and estimated target.
- [x] 246 chart regressions pass; temporary-account browser verifies early labels, local LH PA without false sweep, second-closed-candle aligned tags and unchanged Entry/SL/Estimated TP1. Eight public/auth/dashboard pages and mobile pricing pass sharp-corner/font checks. Original screenshot market OHLC not replayed; proprietary reference font unidentified (Geist approximation). Latest build OK.

## Early evidence and estimated target — Dec 17
- [x] Keep confirmed ten-fractal High/Low and Entry/SL; add cancelable PA/Sweep Watch separate from entries/exits.
- [x] Add display-only Estimated TP1 from untaken confirmed opposing liquidity known at entry; no fabricated target or TP2.
- [x] 244 chart tests and latest build pass. Temporary-account Terminal verifies Watch before lock, forming-wick cancellation, confirmed pivot-aligned tags at tenth right close and unchanged SELL Entry/SL with Estimated TP1; no TP2 or page errors. Original screenshot/natural market move not replayed; reported utils error absent.

## Founding closure and site audit — Dec 15
- [x] Close new applications through the shared page/server switch; preserve existing members and remove reopening promises.
- [x] 875 TypeScript and 21 isolated server/API tests pass; latest build OK, reported utils error absent. Direct submission rejects before database access.
- [x] Browser: 22 public pages render, closed form works on desktop/phone, temporary-account API/Usage/Billing/General and desktop/phone Terminal pass without page errors.
- [x] Audit limits: real payments, Google/email sign-in submission, email inbox delivery and every account/role combination not exercised. Saved security scans have no findings but deep scan is dated Dec 12, not a fresh security guarantee.

## White Indicators backdrop — Dec 15
- [x] Leave the light chart clear when Indicators opens; pure-white dialog, neutral categories and soft shadow. Dark theme and other dialogs unchanged.
- [x] Temporary-account desktop/phone browser checks pass for transparent backdrop, white dialog, neutral selection, search, close and unchanged dark look; no page errors. Latest build OK; reported utils error is not present in current code.

## Insights readability — Dec 14
- [x] Limit top description to two lines, featured titles to one line and enlarge All posts rows; show ten list posts initially.
- [x] Desktop/phone checks pass: two-line top excerpt, four single-line featured titles, larger rows, ten initial list posts and twenty after Show more; no page errors or phone overflow. Latest build OK.

## Qualifying candle SL — Dec 13
- [x] Move BUY SL to qualifying entry candle low and SELL SL to its high; keep entry and pending invalidation rules unchanged.
- [x] 210 chart tests pass; temporary-account controlled-candle Terminal verifies SELL upper wick SL 119 and BUY lower wick SL 85, retained levels and replacement, no EXIT or page errors. Latest build OK. Original screenshot candles were not replayed.

## Larger retest entry candle — Dec 13
- [x] Require retest candle high-low range strictly larger than Candle 1 and Candle 2, with no later-candle number limit.
- [x] 208 chart tests pass, including BUY/SELL strict ranges and Candle 3–7/20 entries. Temporary-account Terminal with controlled candles verifies small/equal SELL rejection, larger SELL entry, retained previous levels through a small BUY and larger BUY replacement; no EXIT or page errors. Latest build OK.

## Dark menu contrast — Dec 12
- [x] Pure white More/account menu text and icons; black timeframe popup without grey row boxes.
- [x] Running Terminal checks pass: white More/account text and icons, black timeframe popup and transparent inactive rows; light menu unchanged. Latest build OK.

## Terminal in-window chart mode — current
- [x] Nudge pair strip left and drawing icons upward while retaining divider gaps and the unchanged website sidebar.
- [x] Replace browser fullscreen with chart-only in-window mode; retain status/OHLC, time/ranges and Escape/click exit.
- [x] Temporary-account desktop/phone checks pass: in-window sizing, light/dark looks, hidden panels, retained status/ranges/canvas, Escape/click exit and unchanged sidebar; 6 regressions pass and latest build OK.

## Terminal header and drawing dialogs — current
- [x] Smaller centered header controls, pair divider clearance and drawing top spacing; preserve website sidebar.
- [x] Top offline/reconnect notice and matching softly blurred delete/text dialogs.
- [x] Temporary-account desktop/phone checks pass: unchanged sidebar/logo, both dialog themes, close/cancel/add/delete and real browser offline/reconnect events; 6 targeted tests pass and latest build OK.

## Compact Terminal header — Dec 12
- [x] Reduce Terminal header/standalone toolbar to 38px and lift drawing tools without changing the website sidebar.
- [x] Temporary-account browser verifies 38px header, raised drawing tools, unchanged sidebar/logo geometry, desktop timeframe/More and phone navigation; latest build OK.

## Legal pages and site audit — Dec 9
- [x] Make Privacy and Terms text-focused without decorative imagery and correct billing description.
- [x] Atomic payment approval/rejection, conditional hash reservation, Fund-only credit, retry-safe funding, no automatic account wipe on approval, server-function CSRF protection.
- [x] 795 TypeScript tests + 35 isolated JS/server tests pass; 13 public pages, mobile legal layouts, temporary-account Billing/Payments/Terminal browser checks pass. Rollback-only Cloud test exercises repeated approval, 30-day duration, immutable final decisions and repeated funding.
- [ ] Real USDT transfer and recipient email delivery remain untested; require an actual payment/mailbox.
- [ ] Qualified legal review of jurisdiction, retention and processor commitments requires owner/legal confirmation; no legal compliance guarantee.


## Chart and page refinements — Dec 9
- [x] Widen/center drawing tools, expand timeframe labels, format OHLC and signed candle changes.
- [x] Center Overview API line and remove redundant Usage pill.
- [x] Extend native grid/time axis into future whitespace, preserve actual candle data and improve same-provider refresh.
- [x] 30 candle/swing/grid tests pass; temporary-account browser checks cover desktop/phone menus, OHLC, drawing alignment, Overview, Usage, visibility refresh and future grid; latest build OK.
- [ ] Millisecond Gold streaming and identical TradingView/OANDA wicks require a suitable live-data entitlement/source; not guaranteed by free proxy feeds.

## White sidebar selection — Dec 9
- [x] Change light dashboard and Terminal selected-page backgrounds to pure white; leave drawing tools and card surfaces unchanged.
- [x] Temporary-account browser checks pass: selected Home/Terminal backgrounds and Overview canvas are white; drawing highlight unchanged. Latest build OK.

## Terminal selected controls — Dec 9
- [x] Hide duplicate desktop top-bar menu and brand, preserving the website rail and phone menu.
- [x] Match selected Terminal sidebar pages and drawing tools to Ask Jenvu in both themes.
- [x] Temporary-account browser checks pass: desktop duplicate controls hidden, rail retained, selected page/tool colors match Ask Jenvu in light/dark, and phone menu opens/closes; latest build OK.

## Terminal-first product change — Dec 7
- [x] Remove JX Bot pages, navigation and visible product references; retain safe handling of existing positions.
- [x] Replace Why Jenvu bot copy at identical word counts and unchanged layout; synchronize FAQs, support and Ask Jenvu.
- [x] Three public/purchasable plans Pro/Elite/Ultra; monthly prices $29/$49/$79 and API credit 20% ($5.80/$9.80/$15.80).
- [x] Meter Terminal indicators and AI together: Pro 10h, Elite 18h, Ultra 24h; enforce daily exhaustion server-side and disable controls.
- [x] Paid news access: Pro 1 pair, Elite 2 pairs, Ultra 3 pairs.
- [x] Activate requested account Ultra and document status; password must be supplied securely, not embedded in code or commands.
- [x] Test changed rules and browser flows; check reported utils error and final build.

## External checks still pending
- [ ] Owner MT5 broker/demo execution checks (not possible here).
- [ ] Actual recipient email receipt awaits a working mailbox; support@jenvu.com was suppressed as unreachable_mx.

## Terminal finishing work — Dec 8
- [ ] Keep news reminders inside the chart and distinguish paid access from feed errors.
- [ ] Add Ask Jenvu response actions and related questions.
- [ ] Add three-market Seasonals selectors and preserve chart selection rules.
- [ ] Investigate candle freshness without mixing market feeds.
- [ ] Verify stats removal, darker chart blocks, navigation links, tests and browser flows.

## Overview Seasonals — Dec 8
- [x] Remove compact Seasonals pair buttons and replace Overview right card with Gold-only historical lines.
- [x] Check the updated Overview in the browser and typecheck.

## Account and High / Low strategy — Dec 8
- [x] Approve and administratively verify the requested existing Google account without changing credentials.
- [ ] Unify swing labels / wick-linked legs / Entry / SL / TP1 and remove TP2 / Swing Break wording.
- [ ] Verify strategy tests, account access and final code checks.

## Chart stability and presentation — Dec 9
- [x] Preserve forming candles during tick gaps and replace synthetic closed candles with server history on tab return.
- [x] Add standalone High / Low labels, larger drawing icons, aligned grid and readable scales / normal OHLC.
- [x] Run candle regression tests, check the chart in browser and save changes.

## Payment cleanup and chart time scale — Dec 9
- [x] Remove purchase-offer banner and purchase promo input; preserve separate billing gift redemption.
- [x] Increase native intraday time-label density without altering OHLC or swing timestamps.
- [x] Run 21 candle/swing regression tests, passing error check and temporary-account payment/loaded-chart browser verification. Exact OANDA wick equivalence and fixed 90-minute ticks at every zoom are not verified or guaranteed.

## Terminal layout and server candle recovery — Dec 9
- [x] Remove website rail / left inset; align menu logo over drawing tools and move pairs right.
- [x] Replace synthetic closed Gold buckets with real refreshed server OHLC, preserving forming extrema and uniform scale stability.
- [x] 22 candle/swing regressions pass; temporary-account browser confirms no rail, zero inset, logo menu and visibility refresh.
- [x] OANDA connection declined; user instead chose Twelve Data and saved MARKET_DATA_API_KEY. Provider returned Gold candles in the secure availability check.

## Twelve Data and restored layout — Dec 9
- [x] Restore desktop website rail, original top-bar logo/link and pair spacing.
- [x] Add private Twelve Data Gold history with original OHLC and no cross-provider chart ticks.
- [x] 25 regressions pass; latest build OK; temporary-account browser confirms Twelve Data chart response, restored rail/inset/logo and menu open/close. Exact OANDA wick equivalence is not promised.

## Compact Terminal and free feed — Dec 9
- [x] Compact centered drawing tools/header, single-line OHLC/indicator names, bold timeframe groups and hover/focus scrolling.
- [x] Restore free Gate-first Gold feed without deleting the stored private key.
- [x] Latest build OK; 23 candle/feed/grid tests pass. Temporary-account browser checks cover compact toolbar/header, non-wrapping OHLC/indicator names, hover scroll, actual Gate/Binance chart/quote responses, tab-return refresh and phone menu.

## Terminal pending fixes — Dec 12
- [x] Merge status/OHLC row, square joined indicative badge, compact Ask Jenvu/More buttons; show actual feed name.
- [x] Remove pressure entry gate, retain sweep/displacement, hide trade levels on fresh swings; keep 10M excluded.
- [x] Share DST-aware New York weekend cutoff, preserving winter Friday final hour.
- [x] 185 chart regressions pass; build OK; temporary signed-in account verifies loaded chart, joined OHLC, 28px Ask/More and working More menu. Exact OANDA candles are not verified or promised.

## Policy, Terminal menu and API allocations — Dec 12
- [x] Plain Refund, Risk and Cancellation pages; borderless joined indicative badge.
- [x] Compact Terminal drawer with accessible overflow on short screens.
- [x] Pro/Elite/Ultra API credits $10/$20/$35; daily tokens 2.5M/6M/12M; RPM 15/30/60. Match payment data, support and tests; preserve historical balances and legacy tiers.
- [x] Verify policy pages, pricing, Terminal menu/badge, tests and current error check.

- [x] 71 targeted tests pass; latest build OK; temporary-account browser confirms all three policy pages, all plan credit/RPM/token values, loaded Gate chart/borderless badge and desktop/phone drawer with no routine scrolling. Actual paid transfer not performed.

## Latest Terminal and API refinements — Dec 12
- [x] Restore spacious three-plan payment cards and enforce Pro 1M/10 RPM, Elite 2M/15 RPM, Ultra 2M/25 RPM across keys.
- [x] Position draggable Terminal Ask Jenvu beside the scale; normal larger asset title, square Indicative and rounded Real-time.
- [x] Extend provisional swing extremes without revising earlier confirmed history; keep 10M strategy excluded.
- [x] 244 regressions pass, latest build OK; temporary-account browser verifies pricing limits, spacious cards, loaded chart title/badges, default panel position, drag/reopen and mobile reachability. Real concurrent API traffic and an open-market swing were not exercised.

## Dark Terminal and drawing controls
- [x] Grey header/pair controls and reference-matched status badges without background bleed.
- [x] On-screen drawing confirmation and selection/copy/paste keyboard shortcuts.
- [x] 22 targeted regressions pass; latest build OK; temporary-account browser verifies grey controls, status badges, Ctrl A/C/V/P, batch delete/cancel, remove-all, note input isolation and phone popup reachability with no native dialogs/page errors.

## Terminal entry-to-entry — Dec 13
- [x] Causal Candle-2 wick retest, natural SL and opposite-entry exit; regression tests.
- [x] Separate 30-day history layer and green five-minute hold reminder with pause control.
- [x] Temporary-account desktop/phone history checks pass with real Gate candles; synthetic active-trade five-minute green reminder and pause pass. Latest build OK; save changes.

## Terminal entry display correction — Dec 13
- [x] Remove all swing EXIT labels, including standalone history-off exits; keep internal risk handling.
- [x] Include confirmed High/Low labels over available 30-day history.
- [x] Temporary-account real 15M chart verifies Entry/SL and High/Low labels, no EXIT with history on/off; 199 chart regressions pass and latest build OK.
- [x] Owner confirmed existing Candle-2 wick retest timing; do not add seven-right-bar entry delay.

## Clean Terminal wick-retest strategy — Dec 13
- [x] Remove backtest indicator, summary and hold reminder; retain normal High/Low labels and live Entry/SL.
- [x] Preserve Candle 2 as reference only, later wick touch plus beyond-wick close; prevent weaker extremes replacing pending swing references.
- [x] 202 chart regressions pass; temporary-account desktop/phone verifies no backtest option, summary, reminder or EXIT. Controlled chart candles verify SELL 104 / SL 120, not premature SELL 108. Latest build OK.

## Terminal mobile navigation — Dec 13
- [x] Restore full-height phone drawer, remove duplicate header menu, move appearance switch to header, hide phone status/OHLC.
- [x] Phone and tablet checks pass: full-height 260px drawer, one header theme switch saved across reloads, phone status hidden and tablet navigation retained. 211 chart/theme/market-selection tests pass; latest build OK.
- [x] Combined browser check passes all 42 real chart payloads (XAU/USD, BTC/USD, EUR/USD × fourteen timeframes), desktop/phone/tablet controls and no page errors.

## Terminal current reference and 1-minute Gold — Dec 13
- [x] Keep latest confirmed Entry/SL to chart edge until a new confirmed entry replaces it; preserve internal stop handling.
- [x] Request Gold weekend history through the last open trading hour from Gate/Binance.
- [x] 205 chart regressions pass; temporary-account browser verifies real Friday 1-minute Gate candles, stopped Entry/SL retained, new confirmed BUY replacing SELL and phone display; latest build OK.

## Pullback SL and optional entry email — Dec 13
- [x] Fix SL to Candle 2–entry lowest BUY / highest SELL wick; controlled Terminal checks verify intervening wicks, retained levels and replacement.
- [x] General Settings persistent OFF-default email switch and combined message pipeline; temporary-account ON/OFF reload and mobile checks pass, unauthenticated processor requests rejected.
- [x] Owner confirmed entry-to-entry, no fixed TP; combined email reports previous signal exit in price points, not invented dollar profit. All 219 strategy/email regressions pass; latest build OK.
- [ ] Activate scheduled email sending and verify inbox delivery after notify.jenvu.com is configured; no schedule enabled while sender setup is absent.

## Login presentation — Dec 13
- [x] Split login, Jenvu branding and shared white/black theme; existing sign-in flow preserved.
- [x] Correct white-action contrast and pure-white Overview descriptions in dark mode.
- [x] Generated and added owner-selected 4-second 720p astronaut video with pause/play and reduced-motion support.
- [x] Browser passes desktop/mobile themes, real video playback/pause/reduced motion, email navigation and temporary-account dashboard contrast; latest build OK. Actual Google/email authentication was not exercised.

## Rocket-image login — Dec 13
- [x] Replace video and controls with uploaded rocket image and black “Don't Look / Just trade” headline.
- [x] Remove Google/Lovable buttons and open email login directly, preserving existing security checks.
- [x] Desktop/phone checks pass: loaded rocket, black headline, no video/social buttons, both themes, direct email/password and recovery navigation; 16 authentication/theme tests pass and latest build OK. Actual sign-in submission was not performed.

## Login finishing — Dec 14
- [x] Restore managed Google button and lower the rocket headline.
- [x] Remove Cloudflare from password/code login only; preserve signup, MFA and eligibility protection.
- [x] Desktop/phone and both-theme checks pass: Google button, lower black headline, email/password navigation, no Cloudflare requests or page errors. 25 authentication/theme tests pass; latest build OK. Actual Google/email sign-in not submitted.

## Terminal library and neutral look — Dec 14
- [x] Indicators box regrouped under Personal / Built-in / Smart money headings with a Name/About table; only real indicators listed.
- [x] Blue tint removed from Terminal grid, lines, hovers and panels in both looks.
- [x] Theme icon moved left of Technicals & News on desktop; phones keep it in the header. Signed-in browser check passes in both looks and on phone.

## Fresh-swing exit and faster High / Low labels — Dec 15
- [x] Exit the 15M High / Low trade at the first fresh opposite swing; Terminal beep and notice; separate exit email under the existing opt-in.
- [x] 224 chart/email tests pass; type check and build OK; signed-in Terminal loads with no page errors.
- [x] Live exit notice and three sound oscillators verified in running Terminal with controlled candles; naturally occurring market exit not witnessed.
- [ ] Exit/entry email delivery waits on the owner connecting email.
- [x] Synchronize first displayed opposite High/Low label and exit, including forming candles; Entry/SL unchanged. 230 chart/email regressions pass; prepared email processor uses the same forming-label detector, sending remains disabled pending sender setup.
- [x] Restore original compact two-line Indicators list; temporary-account desktop/phone checks pass in both themes. Controlled EUR/USD 15M forming low shows SELL exit notice at 99, retains Entry 101.5 / SL 107, creates three sound oscillators and no repeat after dismiss/refresh.

## News pair logos — Dec 15
- [x] Replace Calendar pair filter and event-badge names with shared market logos, retaining accessible names and title hints.
- [x] Temporary-account controlled-data desktop/phone checks pass: images loaded, no text pair badges, filters work, no overflow or page errors; latest build OK. Live paid-account news data was not exercised.

## Killzones and scam investigation — Dec 15
- [x] Upgrade Killzones presentation with six logo-led markets, clocks and clear activity windows; official Nasdaq/NSE logos identify indices.
- [x] Shared modern Scam Check/Scam Tool desk; opt-in public company/domain research, evidence cards and existing OmniRoute-first AI interpretation. Live company check produced seven public sources and a cited AI report; a subsequent AI outage preserved sources and showed incomplete review.
- [x] 16 session/evidence regressions pass; desktop/phone all market and tool selections, loaded logos, consent and reload checks pass. Latest build OK; reported utils.ts error is not present in current code. Live company AI success and provider-unavailable fallback exercised; no payment, private-wallet blacklist or legal-licence verification claimed.

## Dialogs, news and steady selectors — Dec 15
- [x] Remove Indicators/API dialog shadows and API backdrop blur/tint; short deduplicated “API key copied” success popup.
- [x] Remove chart-top news reminder; retain Technicals & News.
- [x] Equal-size original Nasdaq/NSE logos, illustrative session activity graph and stable scrolling for both market selectors and both investigation pages (router reset and browser anchoring).
- [x] 237 chart/session/email regressions pass; temporary-account desktop/phone dialog, index-logo, scroll, actual API create/copy checks pass. Controlled first-visible swing exit produces three sound oscillators with no repeat; naturally occurring market exit not witnessed. Latest build OK; reported utils.ts error absent from current source.

## Immediate swings and clean exit levels — Dec 15
- [x] Restore early provisional HL/LH turns inside the previous seven-candle range without ATR display wait; preserve closed entries and SL.
- [x] Hide exited Entry/SL until the next entry, including latched forming exits; retain one sound/notice.
- [x] 234 chart/email/sound tests pass; temporary-account controlled Terminal verifies active SELL levels, forming low exit and hidden levels, three oscillators with no repeat, then new BUY Entry 105 / SL 99. Desktop/phone dark Indicators checks pass; latest build OK and reported utils error absent. Natural market exit and original screenshot candles were not replayed; prepared email delivery remains untested.

## Preserve intermediate High / Low swings — Dec 15
- [x] Reproduce missing confirmed and provisional intermediate swings in both directions; preserve separated LH/HL and compare new labels against the visible sequence. Entry/SL calculations unchanged.
- [x] 238 chart/email/sound tests pass; temporary-account Terminal canvas retains LH → HL → HH after reload. Controlled exit hides Entry/SL, sounds once, and new qualifying entry restores new levels; latest build OK. Original screenshot OHLC and naturally occurring market exit were not replayed; email delivery remains untested.

## Restore 10-fractal High / Low — Dec 15
- [x] Shared ten-candle fractal base across labels and causal replay; Entry/SL retest formulas unchanged.
- [x] Owner chose confirmed-only: no provisional labels or forming exits; exit on next displayed opposite ten-fractal confirmation and hide exited Entry/SL until a new entry.
- [x] 239 chart/email/sound regressions pass, including BUY/SELL nine-vs-ten closed right-bar boundaries. Temporary-account Terminal verifies hidden unconfirmed HL, confirmed HL/exit on tenth closed bar, one three-beep cue, hidden old levels and new BUY Entry 103 / SL 97; desktop/phone dialog checks pass. Latest build OK; reported utils error absent. Natural market exit, original screenshot OHLC and recipient email delivery untested.

## Restore responsive High / Low — Dec 15
- [x] Superseded by the Dec 17 request for confirmed-only ten-fractal High/Low.
- [x] Superseded: verify the requested ten-fractal rules below instead.

## Strict 30M confirmation — Dec 17
- [x] Enable separate closed one/two-candle PA and strong held sweep labels on 30M, without changing 15M Entry/SL or pool sweeps.
- [x] 237 chart tests pass, including nine new strict-30M regressions. Temporary-account Terminal verifies 30M controls, unchanged 15M gates, no labels on forming Candle 2 and strong Sweep/PA on its close without Entry/SL. Latest build OK; current utils.ts has no reported number/string error. Naturally occurring market confirmation not witnessed.

## Ten-fractal and pivot-anchored tags — Dec 17
- [x] Restore confirmed ten-fractal labels and corresponding exits; keep wick-retest Entry/SL formulas.
- [x] Anchor strict 30M Sweep/PA evidence to displayed High/Low wicks, retaining actual confirmation timestamps.
- [x] 236 chart regressions plus email/sound tests pass; temporary-account Terminal verifies no HH/tag before tenth right close, then wick-aligned HH/Sweep/PA without Entry/SL or page errors. Latest code checks pass; supplied utils error absent. Original screenshot and natural market move not replayed.


## Clean multi-timeframe swing strategy — Dec 17
- [x] Filter premature High/Low turns and align fresh-swing exits with displayed labels.
- [x] Enable unchanged Entry/SL and estimated liquidity TP on 15M/30M/45M/1H/4H, with visible immediate-exit instructions; keep PA/Sweep.
- [x] Run regressions, signed-in Terminal checks and latest typecheck.

- Verified 265 tests and temporary-account browser controls on five timeframes. Controlled 30M SELL Entry 101.50 / SL 107.00 / Estimated TP1 80.00 stays open after two right candles; third closed pullback shows HL and hides all exited levels. Original screenshot OHLC, natural live exit and email delivery were not exercised.

## Platform request tabs — Dec 20
- [x] Add dashboard-style code editor and cURL, Python, Node.js, OpenAI SDK tabs with existing logos.
- [x] Verified all four language tabs, loaded logos, keyboard switching and exact selected-code clipboard copy at 390px/1280px in both themes; latest build OK. Examples were not sent to the live API.

## Dashboard font and original colors — Dec 20
- [x] Restore themed login actions and shaded fields; restore dashboard light/dark section surfaces.
- [x] Match dashboard inner pages, sidebar and Terminal chart labels to homepage XVF.
- [x] Verified original Google/Next backgrounds, shaded email/password fields, square corners, dashboard Home/API/Billing surfaces and XVF interface/sidebar on 390px/1280px in both themes; Terminal interface and canvas mount checked, live candle loading/trades and actual login submission not exercised.

## Project Revival dashboard — Dec 21
- [x] Replace dashboard shell, sidebar and Overview with Revival presentation and Jenvu links.
- [x] Move Usage/API Keys/Models/Code into lower Settings menu; restyle all account pages with sharp reference cards.
- [x] Verify 1280px/390px, both themes, Overview/menu, General/Personal/Security/Billing/API/Models/Code/Documents/Payments/News, Chat draft handoff and Terminal controls/canvas mount. Numeric cn regression passes; newest build OK. Checks used an approved temporary test account, not the owner. Live candles, AI submission, payments and account edits were not exercised.

## Exact Project Revival correction — Dec 21
- [x] Replace the console shell with the actual reference sidebar/topbar and welcome layout, including Terminal navigation.
- [x] Copy exact reference theme tokens, DM Sans, rounded sections and Settings/Usage spacing.
- [x] Verify desktop/mobile, both themes, navigation and existing account pages; check the reported utils error.

- Verified reference shell without legacy navigation, DM Sans, 36px/28px welcome composer, 18px Usage group, rounded Settings cards, all account-page navigation and Chat draft handoff at 1280px/390px in both themes. Terminal shares the shell with a viewport-contained canvas; live candle loading was not exercised. Temporary account used; numeric utils test and latest build pass. AI replies, payments and account changes not submitted.

## Revival Images, Students and Chat — Dec 21
- [x] Restore original Terminal shell without changing chart behavior.
- [x] Copy Images gallery/assets and sidebar icons; add Students learning screen.
- [x] Copy grouped Settings popup and slim collapsed rail.
- [x] Replace old Chat presentation, preserve model/code/document functions, verify attachments and temporary mode.
- [x] Check desktop/phone, both themes and current type errors.
- [x] Wire Get app to the existing site Download app page, as owner requested.

- Verified temporary-account navigation, text/ZIP/photo attachment reading and removal, all four image categories with loaded original assets, Students prompts, Settings/developer links, 60px rail, original Terminal controls and Get app navigation. Desktop/phone both themes and no horizontal overflow checked; 57 focused tests pass. Latest code check OK. Live AI/image generation, notebook lesson/progress tracking, payments and live candles were not exercised.

## Revival refinements — Dec 21
- [x] Move News and Code into More; API Keys directly below Images.
- [x] Add shared Images controls, centered scroll selection, compact News, rounded cards and one-line Students labels; remove the welcome image promotion.
- [x] Verify stable Settings, image controls, model selection, uploads, desktop/phone themes and original Terminal.
- Temporary-account browser checks pass, including stationary desktop/phone Settings within the viewport, centered scroll zoom, image preference handoff, model picker, text attachment removal, rounded Profile and single-line Students. Nine focused tests and latest build pass. Paid News feed, live image generation/AI replies, payments and live candles were not exercised.

## Revival conversation and history — Dec 21
- [x] Restore full Students titles, uniform pill composers and screenshot profile/rail.
- [x] Preserve multiple private conversations with search, pin, rename, delete and temporary isolation.
- [x] Copy reference thinking/messages/actions; remove extra composer controls.
- [x] Verify desktop/phone themes, saved chat reload, account isolation and utils.

- Verified live AI reply/thinking, two retained chats, refresh restore, pin/rename/delete, temporary isolation, search, light/dark desktop/phone, uploads, Students model/prompt handoff, More and original Terminal. Owner RLS blocked another-account read/insert; 18 focused tests and latest code check pass. Generated image binaries still use the existing non-persistent image flow; paid News, real payment and natural market candles not exercised.

## Personal assistant experience — Dec 21
- [x] Restore white welcome/composer and image chip; add microphone query input.
- [x] Add private Personal Intelligence, editable instructions/memory, AI-only task settings and Browser permission controls.
- [x] Add explicit public chat sharing and owner link list, copy/delete/delete all.
- [x] Wire shortcut popup/actions, Help submenu and screenshot typography/spacing.
- [x] Test persisted settings, public-link revocation/privacy, chat/task behavior, phone/desktop and latest code check. Remote browser/code execution excluded by owner choice.

- Verified temporary-account live AI Task response with saved instructions, persisted memory/instructions/task/web/browser settings, shortcut keyboard/menu actions, simulated speech transcript and unsupported-browser fallback, explicit public sharing/anonymous read/single and all-link revocation, owner isolation and chat-delete cascade. Desktop/phone light/dark and original Terminal checked; 46 focused tests pass and latest build OK. Real microphone audio, image generation, paid News, real payments and natural trading activity were not exercised. Task mode intentionally excludes remote browsers/code execution.

## Images and sidebar reference — Dec 21
- [x] Match Restyle/photo/style composer and larger scroll-focused gallery.
- [x] Widen sidebar and align icons; match Revival reply presentation without changing saved chat behavior.
- [x] Verify desktop/phone gallery, composer controls, conversations and latest code check.
- Temporary-account checks pass: 348×529 desktop active card, vertical/horizontal wheel, keyboard selection, actual phone touch swipe, style dropdown, photo upload/removal, aspect-ratio options and equal sidebar rows. Saved reply presentation/actions checked with a simulated fixture; the live AI attempt returned an interrupted response. 12 focused tests and latest build OK. Actual image generation and microphone audio not exercised; Terminal unchanged.

## More, search and conversation reference — Dec 21
- [x] Match right-side More flyout, top search/collapse controls and chat action menus.
- [x] Copy upload presentation and Revival reply/timeline/table/source styling; preserve Jenvu data and link permissions.
- [x] Verify saved-chat actions, uploads, conversations, phone/desktop themes and code checks; Terminal unchanged.
- Temporary-account checks pass: desktop right-side More and mobile screen fit, only Customize/News/Code, separate search/collapse, real-title search, pin/rename/share/delete confirmations and reload, photo/document/ZIP read/removal, Images tool, reply timeline/table/source pills, link confirmation and clipboard copy. In-place edits replace their branch, Stop works and edits persist on reload; 16 regressions and latest build pass. Light/dark and original Terminal verified. Reply presentation used saved fixtures; a live AI response was interrupted, so successful live answering and regeneration remain unverified. No image generation or microphone audio exercised.

## Final screenshot correction — Dec 21
- [x] Match full upload menu and centered Search chats popup.
- [x] Complete chat options including export; guard repeat blank New chat.
- [x] Remove wrong-page flashes and compact Images/composer.
- [x] Verify desktop/phone interactions, navigation and regressions.

- Aarzi account: centered search/Recents/no-results/open/keyboard, full upload menu with real text and ZIP reads, visible Pin/Rename/Share/Export/Delete, markdown download contents, repeated blank New chat without DOM remount, draft reset, compact Images wheel focus and phone fit pass. Navigation observer found no old Saved Signals or duplicate Chat during Images/Students/Chat transitions; latest build and 17 focused tests pass. Drive/web-search/More tools remain reference-style unavailable controls; actual AI generation and microphone audio not exercised.
