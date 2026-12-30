# Gold M30 seven-day comparison

Checked 30 December 2026. Gate XAU_USDT M30 data fetched on this turn; fixture kept with the tests. Window: 23 December 09:00 UTC through 30 December 09:00 UTC, last fully closed candle. Each prefix uses at most 400 bars, the M30 native window.

- 336 actual closed prefixes and 2,864 anchor observations match the Terminal's shared TypeScript selection: displayed High/Low labels, confirmation anchors, spike predicates, selected side, Entry and initial SL.
- Native M30Baseline original-stop/opposite-turn exit candle and price match the TypeScript confirmation baseline for those prefixes.
- M30TrailingStop matches Terminal advanceBreakeven's step-up stop for the fixture's favorable candle-extreme quotes. Native risk tests separately check BUY/SELL 1R–10R, no loosening and Pakistan/New York DST boundaries.
- 60 synthetic prefixes with 69 anchors also pass.

## Not certified

This is not an MT5 compile or tick backtest. It compares structural selection on the same raw Gate candles; it does not apply historical session/news eligibility, Terminal's retained browser state, feed-scale corrections, broker holidays, broker OHLC, historical calendar availability, spread, actual partial fills or a full trailing-exit tick sequence. The raw seven-day series includes the provider's weekend/holiday candles, which a live broker may not supply. Fixed TP does not exist: TP1/TP2/TP3 are reference risk levels, not execution targets.

Customer EX5 stays locked until owner MetaEditor compilation and demo verification. Customer setup preset/PDF contain no strategy source. No 100% anti-copy/AI-proof claim is made.

## Other checks

167 related access/Signals/news/risk tests pass; 13 actual HTTP-handler/IP compatibility tests pass; native risk and license tests pass. Actual public Ask Jenvu refused JX Bot source reproduction. Browser checks exercised square Bot sections, FAQs, desktop/phone navigation, homepage/Pricing inclusion, both setup downloads and white theme. PDF downloaded with one readable page; visual QA found no clipping/overlap. Signed-in dashboard/Terminal could not be checked as the owner because this session has no matching app account. Atomic concurrent database cap was reviewed, but simultaneous database writes were not exercised in this turn.
