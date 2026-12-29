# Pair-specific entry timing check

## Scope and method

Cutoff: 29 December 2026, 05:46 UTC. Compare trailing 44, 30 and 7 elapsed days, with earlier candles for warm-up. Replay only closed 30M prefixes, bounded to 400 candles, with the app's current PA/Sweep engine, Choppy removed, two-hour weekly opening wait, existing spike/body vetoes and step-up trailing. Persist accepted entries in the replay and advance their risk after a provisional pivot disappears, matching the current Signals collector. Exclude open results.

Compare entire reruns, not a post-hoc removal of saved losing trades. Each reached-1R closed trade books 70% at 1R and 30% at its recorded exit. Track both risk-normalized R and weighted price movement: improving win rate or R alone does not prove improving fixed-size total return. No broker spread, commission, swap, slippage, exact tick order or live orders are included. Higher timeframe rule coverage is tested, not a profitability backtest on those timeframes. This is a retrospective sample, not out-of-sample proof.

## Gold

Source: Gate XAU_USDT, with the same dated market-closed filter as the app. Available candles: 8 November 2026 22:00 UTC through 29 December 2026 05:00 UTC.

Owner selected both pauses: 00:00–06:00 and 12:00–15:00 Pakistan time (UTC+5, fixed). Only new 30M–1D entries and their PA/Sweep/Watch evidence are blocked; structural labels, issued signals and existing risk management continue. Previously archived signals are not deleted or rewritten.

| Elapsed window | Baseline closed trades | Baseline gross 0.05-lot estimate | Both pauses closed trades | Both pauses estimate |
| --- | ---: | ---: | ---: | ---: |
| 44 days | 70 | $734.95 | 52 | $1,080.46 |
| 30 days | 49 | $1,029.33 | 39 | $1,037.33 |
| 7 days | 11 | $272.63 | 9 | $333.08 |

Dollar values use the existing Gold-only 100 oz/lot assumption. These reruns differ from earlier conversational numbers: they use the current immutable-issued-signal settlement and exact cutoff. They do not replace the published archive.

## BTC/USD

Source: Binance BTCUSDT, matching the Terminal's primary traded OHLC source, rather than the earlier Gate comparison. Available candles: 8 November 2026 06:00 UTC through 29 December 2026 05:00 UTC.

| Elapsed window | Baseline closed trades | Baseline weighted BTC price movement | Gold pauses closed trades | Gold pauses movement |
| --- | ---: | ---: | ---: | ---: |
| 44 days | 94 | -102.815 | 55 | -1,440.480 |
| 30 days | 63 | +2,662.432 | 39 | +446.014 |
| 7 days | 13 | -1,080.870 | 10 | -1,446.863 |

These are price-movement units, not a customer dollar return: no broker BTC contract size was supplied. Copying Gold's two windows harms total movement in all three samples. Do not copy the blanket Gold pause to BTC. The sampled BTC baseline itself is not consistently profitable.

The additional candidate pauses (00–06, 12–15, 03–06, and 21–03 PKT) also reduced the 30-day fixed-size movement versus baseline. Even the 12–15 pause, which improved the 44-day result, reduced the 30-day result from +2,662.432 to +2,064.091. No tested BTC pause improved total fixed-size return consistently across the longer samples, so leave its clock windows unchanged rather than optimize win rate.

## EUR/USD

Source: Yahoo EURUSD=X 30M spot OHLC. The source's recent flat-row fraction did not trigger the Terminal's CME fallback rule; use the same selection rather than silently switching to futures. Available filtered candles: 6 October 2026 23:00 UTC through 29 December 2026 05:00 UTC. Actual returned coverage, not the requested API range, determines availability.

| Elapsed window | Baseline closed trades | Baseline weighted pips | 21:00–03:00 PKT closed trades | Weighted pips |
| --- | ---: | ---: | ---: | ---: |
| 44 days | 92 | -59.912 | 75 | +17.407 |
| 30 days | 59 | -71.966 | 47 | -24.816 |
| 7 days | 14 | -59.993 | 10 | -46.854 |

The separate 21–03 pause improves weighted fixed-size movement across all three samples. Add this EUR-only new-entry window, not Gold's two windows. Important: improving a loss is not making a profit; the 30/7-day EUR samples remain negative. These are pips, not dollars without an agreed EUR broker contract/position size. The retrospective selection is not independent validation and does not prove future benefit. Other tested candidates were 00–06, 12–15, both Gold windows and 03–06.

## Verification

- Boundary tests use start-inclusive/end-exclusive PKT windows on every supported 30M–1D interval; below 30M is unchanged.
- Historical paused confirmations cannot reappear as new entries after a window ends.
- PA/Sweep/Watch evidence is suppressed with the entry; structural High/Low stays.
- Already issued BUY and SELL signals continue their stops, breakeven and step-up trailing inside a pause.
- Weekend gaps and a shortened 45M session bucket do not change the inferred decision close.
- Public Signals page and archived trade-log region render in the running browser. Full signed-in Terminal was not exercised.
- 477 chart/Signals tests pass with both final pair windows, including Gold/EUR entry/tag suppression on all nine supported intervals and BTC no-pause checks. Latest build check is clean; the reported utils line-8 assignment is absent from the current helper.