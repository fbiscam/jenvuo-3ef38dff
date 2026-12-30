# Jenvu Gold M30 — source release candidate

Files: `Jenvu M30 EA.mq5` and `Jenvu M30 Engine.mqh`. Put both in the same MT5 Experts folder, compile the MQ5 in MetaEditor, and attach it only to an XAUUSD/Gold M30 demo chart. `MyIP` must be the public IP registered on your Jenvu account; allow WebRequest to `https://jenvu.com`. The separate M30 default Magic is 193030, so it does not manage the existing H1 EA's orders.

## Trading rules

- Closed M30 broker candles are converted to UTC for the chronological 400-bar engine. No forming candle confirms an entry.
- The local engine ports Terminal ten-fractal history, alternating High/Low, five-sided/one-ATR ordinary turns, three-left-bar local PA candidates, 1.2-ATR strong-swing gating, first qualifying one/two-candle strict Price Action or strong held Sweep and latest-three-anchor selection.
- Confirming close is the signal entry reference; confirming wick is the initial SL. No old H1 maximum-SL clamp, dollar ladder, fixed 3R TP, or two-loss breaker is applied.
- Prior Wilder ATR veto: range >=2.2 ATR, or range >=1.5 ATR with body >=85%.
- Pakistan new-entry pauses: [00:00,06:00) and [12:00,15:00). Weekly opening waits until Sunday 19:00 New York, DST-aware; Gold's weekend is also respected. A blocked close is never queued for later.
- Local MT5 high-impact USD/CNY/EUR events block new entries within inclusive 30 minutes either side. Missing MT5 calendar blocks new entries, not position protection. The web Terminal uses its own calendar: providers can differ.
- Fixed order request 0.05 lot, rounded down to broker step without increasing exposure. Unsupported minimum/maximum volume or invalid original wick stop skips the order, rather than changing the strategy SL.
- At 1R request 70% partial close; remainder trails. Broker step 0.01 means 0.03 closes and 0.02 remains (60/40), not mathematically exact 70/30. If broker minimum makes a valid split impossible, full volume trails and HUD explains it.
- Trailing: 1R => entry, 2R => 1R, 3R => 2R, ... no upper R cap. The signal entry reference is retained, so actual broker fill profit differs. Stops are persisted before modification; an observed stop touch latches full-close intent and retries until flat, including after restart/bounce. Previously armed stops cannot loosen.
- A closed one-candle opposite-wick reversal or qualifying displayed opposite swing exits the remaining position. Original broker SL and local protection remain active during news/session/license pauses.
- Reused IP license check and minute account reporting. Explicit refusal never uses cached grace; transient outages permit previous-license grace but new entries stay paused. Server-issued daily safety stops retain a day lock. The bot does not accept legacy remote commands.

## Verification and limits

`python3 tests/test_mt5_m30_engine.py` compiles the actual pure engine as C++ and compares 60 deterministic closed prefixes (69 qualifying anchors) with the current Terminal TypeScript modules. `test_mt5_m30_risk.py` checks actual 1R–10R trailing and PKT/New York DST boundary predicates. These are native predicate checks, NOT MetaEditor compilation, MT5 execution tests or profitability backtests.

This environment cannot compile EX5 or run MetaTrader. Full A-to-Z execution equivalence is not certified. Broker OHLC, UTC offset, bid/ask fills, commission, partial-close handling and calendar availability must be checked on a demo account. Strategy Tester intentionally refuses attachment because verified historical UTC offsets and historical calendar simulation are not supplied; it must not silently bypass licensing/news or fabricate a backtest.

Before customer release: compile with zero errors, verify account registration/license refusal/outage and minute reports, BUY/SELL closed entries, broker partial volume, no duplicate orders after restart, latched failed-close retries, opposite-swing exits, session/news boundaries, and both hedging/netting accounts. On netting accounts, dedicate the symbol to this EA; manual/other-EA additions to an already-owned netting position cannot be distinguished reliably. Do not share a Magic number between bots.

No M30 customer binary has been published. The old H1 sources and stored compiled archive remain unchanged; the website's M30 binary download stays locked until owner compilation and demo verification. Never present Signals simulations as broker fills or guaranteed returns.

## Customer setup and current access

The public setup preset is `public/downloads/Jenvu-Gold-M30.set` and contains only MyIP and InpMagic. The setup PDF is served from the asset pointer `src/assets/bot/gold-m30-setup.pdf.asset.json`. Neither includes engine source. A verified customer archive must contain EX5, this source-free preset and setup PDF only, never MQ5/MQH files. Do not upload this developer README or source package as a customer download.

Only active paid non-trial plans unlock Bot licensing; a Founding flag, Free tier or credit alone cannot bypass this. Every paid tier allows at most two active IPs. New registration uses a database cap and validation accepts only the oldest two active IP registrations if legacy rows ever exceed the cap.

The last-seven-day native fixture in `scripts/mt5/fixtures/gold-m30-2026-12-30.json` was fetched from Gate XAU_USDT M30 on Dec 30. The test compares 336 rolling closed prefixes from Dec 23 09:00 to Dec 30 09:00 UTC, using up to 400 bars per prefix: High/Low labels, confirmation anchors, spike predicates, selected Entry/initial SL, original-stop baseline exits and step-up stops at actual candle extremes. News/session eligibility is not included in this structural comparison; live tick path, broker execution and partial fills are not reconstructed. Session/DST, live-stop latch and news windows have separate tests. Fixed TP does not exist in this EA. Do not call this a verified MT5 seven-day execution backtest.
