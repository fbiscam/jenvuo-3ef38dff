JENVU EA v8.08 — OWNER SOURCE (EX5 NAHI)
======================================
NAYA PROFIT LADDER — FULL LOT, KOI PARTIAL BOOKING NAHI
- +$5 par entry/breakeven move hata diya.
- +$10 observed net profit: $5 protection target.
- +$15: $10 target; +$20: $15; +$25: $20; phir har $5 par $5 barhta hai.
- Har tick check; H1 close ka intezar dollar ladder ke liye nahi.
- Booked costs/current swap aur broker contract/USD conversion use hotay hain.
- Floor, triggered close aur retry restart ke baad bhi retained.
- Pehle se better broker SL kabhi loose nahi. Old version ki armed exit retained.
- Protection target guaranteed cash booking nahi: future fees, gaps aur slippage
  ki wajah se actual result kam ya loss bhi ho sakta hai.

MAX SL — PRICE DISTANCE, GUARANTEED DOLLAR LOSS NAHI
- Gold: $6.50; BTCUSD: $350; EURUSD: 18 pips from entry quote.
- Normal SL swing wick + buffer; wide wick ho to distance cap lagta hai.
- Broker minimum distance cap se zyada ho to entry refuse hoti hai.
- Fill slippage, lot size aur contract dollar loss ko badal sakte hain.

v8.08 WEEKENDS, TARGETS AUR REMOTE SAFETY
- BTC Saturday/Sunday entries allowed; broker session/quotes/license/risk/news checks still apply.
- EURUSD/XAUUSD Friday 20:00 UTC se Sunday 22:00 UTC shield + owned-position close retries.
- Pro 1%, Elite 1.5%, Ultra 2% of UTC day-start balance; Free keeps $5 base target,
  above $2,500 proportional. Target hit par owned trades close aur day lock.
- Ops Console > JX Bot Controls: global pause/resume, owned-trade close command,
  individual IP/account pause/close, target/risk/SL/news/BTC settings. No Telegram.
- Pause only NEW entries; close optional. Close command locally latched and retried;
  resume cannot cancel a received close retry. Manual/other-magic trades untouched.
- Validation/report about every 60 seconds. Any failed/refused heartbeat clears entry
  permission; no heartbeat for 120 seconds also pauses entries. Not instant remote control.
- Missing/invalid/current-week-unavailable news blocks new entries when shield enabled.
  High-impact server blackout 45 minutes before / 30 minutes after; local calendar also checked.
- Server/DB OFFLINE HUD: new entries locked; local profit ladder/H1 trail + broker SL/TP
  retained. Reattach during outage with an owned open position stays in protection-only mode;
  with no owned trade, license refusal still prevents attachment.
- EA must be running and receive quotes for local protection. Broker/internet outage,
  gaps/slippage or disabled terminal trading can delay/refuse exits: safe-landing is not a guarantee.
- Publish website server changes BEFORE attaching v8.08 on a fresh chart.

H1 ENGINE AUR LADDER PRESERVED
- EURUSD/XAUUSD/BTCUSD H1 only; fresh swing + sweep OR price action.
- Candle 1 / Candle 2 confirmation, original wick intact, one order per swing.
- Full-lot profit-only CLOSED H1 trailing remains; no entry SL, no partial close.
  H1 trail dollar ladder se alag hai: $10 se pehle bhi profitable trail lag sakta hai.
- Original 3R TP; IP/account license binding and telemetry preserved.
- Minimum balance $100. Gold/BTC tier lots:
  $100–499: 0.01/0.01; $500–1499: 0.02/0.03; $1500–2500: 0.03/0.05.
  Above $2500 proportional; broker step par round down. EURUSD 1.5% SL-risk.
- Daily guard account equity minus UTC day-start balance; local loss breaker 4.5%
  maximum, server peak-drawdown guard retained; Ops may tighten local risk limits.

COMPILE AUR VERIFY
1. MetaEditor mein Jenvu EA.mq5 F7 se compile; zero errors confirm karein.
2. MT5 WebRequest allowlist mein https://jenvu.com rakhein; registered MyIP dein.
3. Teeno pairs par demo mein BUY/SELL ladder, SL caps, H1 trailing, TP,
   targets, BTC weekend/broker closures, pause vs close, failed closes and restart test karein.
   WebRequest licensing needs a live/demo chart; offline tester has no license bypass.
   Outage test: disable WebRequest after a valid heartbeat; new entries must stop,
   existing owned positions keep local protection. Re-enable and check recovery.
4. Flat positions par upgrade karein; open trade ka magic na badlein.
5. Verified EX5 wapas dein; customer v8.07 stays unchanged until explicit update request.

Native actual-source checks broker I/O mock karte hain: MetaEditor compilation,
MT5 execution, real broker fills ya profitability certify nahi karte.
Customer binary is source update se nahi badla. Koi guaranteed profit nahi.
