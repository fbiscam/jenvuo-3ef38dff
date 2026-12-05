JENVU EA v8.07 — OWNER SOURCE (EX5 NAHI)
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

BAQI RULES UNCHANGED
- EURUSD/XAUUSD/BTCUSD H1 only; fresh swing + sweep OR price action.
- Candle 1 / Candle 2 confirmation, original wick intact, one order per swing.
- Full-lot profit-only CLOSED H1 trailing remains; no entry SL, no partial close.
  H1 trail dollar ladder se alag hai: $10 se pehle bhi profitable trail lag sakta hai.
- Original 3R TP; news/weekend/day guards, license aur telemetry unchanged.
- Minimum balance $100. Gold/BTC tier lots:
  $100–499: 0.01/0.01; $500–1499: 0.02/0.03; $1500–2500: 0.03/0.05.
  Above $2500 proportional; broker step par round down. EURUSD 1.5% SL-risk.
- Daily target: Free/Pro $5, Elite $10, Ultra $20; above $2500 proportional.
  Daily guard account equity minus UTC day-start balance; loss breaker 4.5%.

COMPILE AUR VERIFY
1. MetaEditor mein Jenvu EA.mq5 F7 se compile; zero errors confirm karein.
2. MT5 WebRequest allowlist mein https://jenvu.com rakhein; registered MyIP dein.
3. Teeno pairs par demo/real-tick tester mein BUY/SELL milestones, SL caps,
   H1 trailing, TP, failed modification/close aur restart test karein.
4. Flat positions par upgrade karein; open trade ka magic na badlein.
5. Verified EX5 wapas dein; uske baad customer v8.06 download replace hoga.

Native actual-source checks broker I/O mock karte hain: MetaEditor compilation,
MT5 execution, real broker fills ya profitability certify nahi karte.
Customer binary is source update se nahi badla. Koi guaranteed profit nahi.
