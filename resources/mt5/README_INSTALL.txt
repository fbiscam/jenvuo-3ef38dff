JENVU EA v8.04 — H1 SWING ENGINE — OWNER SOURCE PACKAGE (EX5 NAHI)
==================================================================
Is package mein sirf MQ5 source, preset aur yeh README hai. Compiled EX5 nahi.
MetaEditor yahan available nahi; logic checks MT5 compile ya backtest nahi hain.
Customer download nahi badlega; is source ko pehle compile + demo test karein.
Verification (2 Dec 2026): 56 native sizing/H1/partial/accounting + 35 licensing/utility checks pass.
Native checks mein broker I/O mocked hai; yeh MT5 execution certify nahi karte.

KYA HAI
- Sirf H1 chart, sirf EURUSD / XAUUSD / BTCUSD (GOLD naam bhi chalega).
  Koi aur timeframe ya pair: Alert + attach refused.
- High/Low: Bar 2 pichli 7 candles se upar/neeche, Bar 1 close hote hi confirm
  (Bar 1 reverse close kare). Pichle opposite swing se kam az kam 1.2 ATR.
- Entry: Liquidity sweep (10 candles ka high/low liya, wapas andar close) YA
  Price action (Pin rejection / Engulfing / Strong reversal, 55% control).
  Dono mein se ek kaafi hai. Entry agli candle ke open par, 1 hi order.
- 2-candle window: Candle 1 par confirmation ho to entry; warna usi observed
  swing ki Candle 2 par naya confirmed sweep / engulfing / strong reversal dekhta hai.
  Fast: Bar 2 swing vs Bars 3..9, Bar 1 reaction. Delayed: Bar 3 swing vs
  Bars 4..10, Bar 2 pause, Bar 1 confirmation. Dono closed reactions original
  wick ko touch/break karein to delayed setup cancel. Candle 2 ke baad expiry.
  Pehle se confirmed magar news/license/position se blocked signal queue nahi hota.
- Duplicate guard: accepted order ka original swing open time account/symbol/magic
  ke liye persist hota hai; Candle 2 ya restart par usi swing ki dobara entry nahi.
  Order refusal timestamp consume nahi karta; purana pin Candle 2 entry nahi banata.
- SL: wick ke peeche — EUR 2 pips, Gold $0.50, BTC $20. Minimum fasla EUR 8 pips,
  Gold $2.50, BTC $150 (broker stops level + spread bhi dekhta hai).
  Maximum SL cap nahi; delayed entry ka SL bhi original swing wick ke peeche.
- Exit: sirf HH/LH/HL/LL label banne par market close NAHI hoti.
  Original wick SL aur original 3R broker TP rehte hain; daily/weekend guards bhi.
- Partial profit: EURUSD +7 pips, Gold +$2.00 price move, BTC +$150 price move
  par original lot ka 50% ek baar close, phir bachi position ka SL entry par.
  BUY ke liye BID, SELL ke liye ASK se threshold check hota hai, har tick par.
  0.28 lot -> 0.14 close + 0.14 runner. Broker step ki wajah se exact half mumkin
  na ho to close neeche round hota hai (0.03 -> 0.01 close, 0.02 runner).
  Minimum lot ko do valid hisson mein split nahi kar sakta to partial skip;
  original SL/TP preserve rehte hain (misal 0.01, minimum/step 0.01).
  SL sirf confirmed volume reduction ke baad entry par; stops/freeze reject karein
  to retry. Restart par completed partial repeat nahi. Better manual SL loosen nahi.
  Sirf armed trigger kaafi nahi: failed partial ke baad price threshold se neeche
  aa jaye to loss/retracement mein partial nahi karega, threshold ka wait karega.
  Entry SL gross breakeven hai, net no-loss guarantee nahi (costs/gaps/slippage).
  Partial profit + runner ka total purane full-lot 3R profit se kam ho sakta hai.
  VPS/net band ho to partial/SL update nahi chalegi; broker SL/TP rehte hain.
- Gold lot: (balance / 2500) x 0.03, broker step ke mutabiq neeche round.
  $2,500 -> 0.03; $5,000 -> 0.06; $3,750 -> 0.04 (0.01 step).
  $2,500 par +$2 price move: 0.01 close, 0.02 runner, phir entry SL.
  Broker minimum/step alag hon to split alag ya skip ho sakta hai; guaranteed nahi.
  Minimum se chhota lot force-up nahi hota; balance <$300 par entry band.
  Broker maximum bhi step ke mutabiq neeche round hota hai.
  Gold ka lot wick distance se nahi ghatega: wide SL par dollar loss zyada,
  1.5% risk cap Gold par NAHI. Daily breaker gap/slippage ko guarantee nahi karta.
  EURUSD/BTCUSD: purana 1.5% balance risk SL tak; sizing unchanged.
- Day (UTC): plan target (Free $10, Pro 2%, Elite 4%, Ultra 6%), 4.5% loss breaker,
  lagataar 2 fully closed losing positions = din lock. Partial deals alag losses nahi.
  Account/server/symbol/magic alag: EUR loss BTC/Gold ka lock ya P&L nahi badalta.
  Day caps har pair ke apne closed + floating profit par; multiple pairs ka combined
  account loss is per-pair guard se zyada ho sakta hai. Prop account limit certify nahi.
- News: USD (EURUSD par EUR bhi) high-impact se 45 min pehle / 30 min baad entry band.
- Friday 20:00 UTC se Sunday 22:00 UTC: positions flat, entry band.
- License: MyIP + website check, har minute live report, chart HUD.
- Inputs: MyIP, InpMagic. Purana default 9244 retained taake existing trade orphan na ho.
  Flat charts par recommended EUR 9244 / Gold 9245 / BTC 9246. Same magic bhi ho
  to symbol isolation hai. OPEN TRADE ke dauran magic change na karein: EA us purane
  magic ki trade manage nahi karega. Live MT5 settings is source update se nahi badalti.
  Naye state keys purane shared day-lock import nahi karte. Saaf UTC day-start par,
  sab positions flat hon tab version/magic switch karein; midday baseline reset se bachein.

WINDOWS COMPILE
1. ZIP extract karein. MetaEditor mein Jenvu EA.mq5 kholein, F7 dabayein.
2. Zero errors confirm karein; Jenvu EA.ex5 banegi.
3. MT5 > Options > Expert Advisors > WebRequest URLs: https://jenvu.com

DEMO TEST — LIVE SE PEHLE
- Purana M15 bot hata dein (open trades ka khayal rakhein).
- EURUSD, XAUUSD, BTCUSD teeno H1 charts par attach karein, MyIP daalein.
- M15 / dusre pair par attach karke refusal check karein.
- Strategy Tester: H1, "Every tick based on real ticks"; entries, wick SL, partial close
  aur remaining entry SL / unchanged 3R TP Journal mein dekhein. Tester mein license/news alag behave karte hain.
- Har pair mein threshold se pehle partial na ho; threshold par half, entry SL aur
  unchanged TP ho. BUY/Sell, odd/minimum lots, netting/hedging, rejected requests
  aur reconnect/restart ke baad duplicate partial na ho. Bare opposite swing trade
  band na kare. Same magic par dusre pair ka loss/target apni position close na kare.
- Gold demo: $2,500 par 0.03, $5,000 par 0.06 lot; wide wick se Gold lot na badle.
  0.01 broker step par 0.03 trade ka +$2 threshold: 0.01 close + 0.02 runner,
  entry SL aur original TP. Broker margin/volume rejection Journal mein check karein.
- 60–90 sec baad Bot Usage par Running, balance aur trades check karein.
  Website account total dikha sakti hai; backend/account aggregation yahan nahi badli.
- Candle 1 entry ke baad Candle 2 duplicate na ho; neutral Candle 1 ke baad valid
  Candle 2 par ek entry ho; wick retake / no confirmation par entry na ho.
  Reattach ke baad traded swing dobara execute na ho. Native checks broker
  order fills, terminal global-variable durability ya MT5 compilation certify nahi karte.

ZAROORI
Pichle 7-din ke results hourly-data simulation thay, MT5 verified nahi.
Koi win rate, profit ya "no loss" guaranteed nahi. Spread, slippage aur broker
execution nateeja badal sakte hain.
