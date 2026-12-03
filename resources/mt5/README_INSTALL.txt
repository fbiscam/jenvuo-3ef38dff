JENVU EA v8.05 — H1 SWING ENGINE — OWNER SOURCE PACKAGE (EX5 NAHI)
==================================================================
Is package mein sirf MQ5 source, preset aur yeh README hai. Compiled EX5 nahi.
MetaEditor yahan available nahi; logic checks MT5 compile ya backtest nahi hain.
Customer download nahi badlega; is source ko pehle compile + demo test karein.
Verification (3 Dec 2026): 69 native H1/trailing/sizing/accounting checks pass.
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
- Full lot: 50% partial close NAHI; entry/breakeven SL move NAHI.
  Poora original lot original SL/3R TP ya explicit daily/weekend guard tak rehta hai,
  jab tak profit-only H1 trailing broker SL ko behtar na kare.
- H1 trailing activation: EURUSD +12 pips, Gold +$3, BTC +$200 PRICE MOVE.
  BUY BID / SELL ASK har tick check. Activation position ke liye persist hoti hai.
  Activation ke baad last CLOSED H1 candle: BUY low - original wick buffer,
  SELL high + buffer (EUR 2 pips, Gold $0.50, BTC $20).
  SL sirf entry se strictly profit side par ho tab move; entry par nahi.
  Har nayi closed candle par candidate; forming/pre-entry candle ignore.
  SL kabhi peeche/loose nahi hota; original 3R TP unchanged, TP trail nahi hota.
  Threshold cross hona foran profit SL ki guarantee nahi: closed candle ka
  buffered wick entry ke profit side par na ho to initial SL rehta hai.
  Activation aur best candidate account/server/symbol/magic/position ke liye save.
  Broker tick-size/stops/freeze check; refusal par 3-sec retry jab quote legal ho.
  Candidate cross ho aur broker update na hua ho to bot market close nahi karta;
  existing broker SL hi protection hai. Price recover ho to pending stop retry.
  Better manual SL aur TP preserve. VPS/net band par new trailing nahi;
  broker ka last accepted SL/TP rehta hai. Restart ka intent preserve hota hai.
  Gross profit-side stop net guaranteed profit nahi: commission, swap, spread,
  slippage aur gaps actual result badal sakte hain. H1 pullback exit karke
  baad ki continuation miss ho sakti hai; highest peak capture guaranteed nahi.
  Koi percentage peak-giveback guard ya separate milestone/breakeven nahi.
- Balance-scaled lot: Gold (balance / 2500) x 0.03;
  BTC (balance / 2500) x 0.05. $5,000: Gold 0.06 / BTC 0.10.
  Broker volume step/max ke mutabiq neeche round; below-minimum force-up nahi.
  $3,750, 0.01 step: Gold 0.04 / BTC 0.07. Balance <$300: entry band.
  Gold/BTC lot wick distance se nahi ghatega: wide SL par dollar loss zyada;
  1.5% risk cap in dono par NAHI. Broker contract/margin alag ho sakte hain.
  EURUSD purana 1.5% balance SL-risk sizing; broker contract-aware calculation.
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
  sab positions flat hon tab version/magic switch karein; purani partial ko reverse
  ya existing entry SL ko loose nahi karega; midday baseline reset se bachein.

WINDOWS COMPILE
1. ZIP extract karein. MetaEditor mein Jenvu EA.mq5 kholein, F7 dabayein.
2. Zero errors confirm karein; Jenvu EA.ex5 banegi.
3. MT5 > Options > Expert Advisors > WebRequest URLs: https://jenvu.com

DEMO TEST — LIVE SE PEHLE
- Purana M15 bot hata dein (open trades ka khayal rakhein).
- EURUSD, XAUUSD, BTCUSD teeno H1 charts par attach karein, MyIP daalein.
- M15 / dusre pair par attach karke refusal check karein.
- Strategy Tester: H1, "Every tick based on real ticks"; entries, wick SL, full volume
  aur profit-only H1 trail / unchanged 3R TP Journal mein dekhein. Tester mein license/news alag behave karte hain.
- Har pair mein activation se pehle original SL; threshold cross ke baad bhi
  candidate entry ke profit side par na ho to original SL. Koi partial/entry SL nahi.
  BUY low-buffer / SELL high+buffer: sirf closed candle, SL ratchet only.
  Original full volume aur original TP preserve; valid tick-size/stops/freeze.
  Failed modification, restart, reconnect, manually improved SL aur price
  candidate cross karne ke cases test karein. Swing label trade band na kare.
- Gold demo: $2,500 par 0.03; BTC 0.05; $5,000 par 0.06 / 0.10.
  Wide wick se Gold/BTC lot na badle, dollar risk barhta hai. EURUSD risk unchanged.
  Margin/volume rejection aur hedging/netting broker behavior Journal mein dekhein.
- 60–90 sec baad Bot Usage par Running, balance aur trades check karein.
  Website account total dikha sakti hai; backend/account aggregation yahan nahi badli.
- Candle 1 entry ke baad Candle 2 duplicate na ho; neutral Candle 1 ke baad valid
  Candle 2 par ek entry ho; wick retake / no confirmation par entry na ho.
  Reattach ke baad traded swing dobara execute na ho. Native checks broker
  order fills, broker stop execution, terminal global-variable durability ya MT5 compilation certify nahi karte.

ZAROORI
Pichle 7-din ke results hourly-data simulation thay, MT5 verified nahi.
Koi win rate, profit ya "no loss" guaranteed nahi. Spread, slippage aur broker
execution nateeja badal sakte hain.
