JENVU EA v8.10 — OWNER SOURCE (EX5 NAHI)
======================================
FIRST ATTACH AUR HUD FIX
- MyIP copy/paste spaces auto-trim; validate aur report mein same trimmed IP.
- License request timeout 6 seconds; transient network/429/5xx/server_error par
  2 attempts. Wrong IP/account/plan refusal kabhi bypass nahi hota.
- OnInit cooldown bypass; dono network attempts fail hon to bot attached rehta,
  new entries locked aur timer automatic recheck karta hai. WebRequest permission
  error ya explicit refusal on flat account still refuses attach.
- Status HUD ki apni row mein; separate compact badge top-right, not Y=100 overlay.
- Properties heading: Jenvu H1 Swing & Profit-Lock Engine.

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

v8.10 LOCAL ENGINE AUR SINGLE STATUS
- External news feed, UNKNOWN-news lock, stale settings lock aur admin remote
  pause/close commands remove. Website controls v8.10 ko pause/close nahi karte.
- Purana MT5 calendar check retained: confirmed high-impact USD events, EURUSD
  ke liye EUR bhi; 45 minutes before / 30 minutes after entries pause.
  Calendar unavailable ho to coverage guaranteed nahi; external-feed failure lock nahi.
- Single colored Status: green ACTIVE (Scanning / In trade), warna real reason:
  license refused, weekend shield, broker closed, confirmed news, daily lock.
- BTC Saturday/Sunday entries allowed when broker open; EURUSD/XAUUSD Friday
  20:00 UTC se Sunday 22:00 UTC shield + owned-position close retries retained.
- Pro 1%, Elite 1.5%, Ultra/Premium/VIP 2% of UTC day-start balance;
  Free $5 base target above $2,500 proportional. Target hit par day lock/owned close.
- Valid registered-IP plan mandatory. Service failure after a verified session
  permits bounded 24-hour license grace, never an explicit refusal. New attach
  without valid license refused; owned positions retain protection-only mode.
- Reports retained; report failure alone does not freeze valid-license entries.
- Local ladder/trailing and broker SL/TP remain independent of service availability.
  Terminal must run with quotes/trading permission; fills/gaps/slippage not guaranteed.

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
  maximum, server peak-drawdown guard retained; local caps fixed in this source.

COMPILE AUR VERIFY
1. MetaEditor mein Jenvu EA.mq5 F7 se compile; zero errors confirm karein.
2. MT5 WebRequest allowlist mein https://jenvu.com rakhein; registered MyIP dein.
3. Teeno pairs par demo mein BUY/SELL ladder, SL caps, H1 trailing, TP,
   targets, BTC weekend/broker closures, single status, calendar news, failed closes and restart test karein.
   WebRequest licensing needs a live/demo chart; offline tester has no license bypass.
   Outage test: after a verified session, temporary service failure uses bounded
   license grace; explicit refusals/expired grace block entries. Check local protection.
4. Flat positions par upgrade karein; open trade ka magic na badlein.
5. Verified EX5 wapas dein; customer v8.09 stays unchanged until explicit update request.

Native actual-source checks broker I/O mock karte hain: MetaEditor compilation,
MT5 execution, real broker fills ya profitability certify nahi karte.
Customer binary is source update se nahi badla. Koi guaranteed profit nahi.
