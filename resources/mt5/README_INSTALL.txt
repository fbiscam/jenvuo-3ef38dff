JENVU EA v8.02 — H1 SWING ENGINE — OWNER SOURCE PACKAGE (EX5 NAHI)
==================================================================
Is package mein sirf MQ5 source, preset aur yeh README hai. Compiled EX5 nahi.
MetaEditor yahan available nahi; logic checks MT5 compile ya backtest nahi hain.
Customer download nahi badlega; is source ko pehle compile + demo test karein.
Verification (2 Dec 2026): 23 native H1 checks aur 34 licensing tests pass.
Checks Candle-1/Candle-2 entries, 55% PA control, original-wick cancellation,
expiry aur restart duplicate guard cover karte hain; broker I/O mocked hai.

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
- Exit: BUY agle swing HIGH par band, SELL agle swing LOW par band.
  Broker par 3R emergency TP bhi lagta hai (VPS/net band ho to).
- Lot: balance ka 1.5% risk SL tak. Broker minimum lot zyada risk de to trade skip.
- Day (UTC): plan target (Free $10, Pro 2%, Elite 4%, Ultra 6%), 4.5% loss breaker,
  lagataar 2 loss = din lock. Lock sab Jenvu charts (same account + magic) par.
- News: USD (EURUSD par EUR bhi) high-impact se 45 min pehle / 30 min baad entry band.
- Friday 20:00 UTC se Sunday 22:00 UTC: positions flat, entry band.
- License: MyIP + website check, har minute live report, chart HUD.
- Inputs: MyIP, InpMagic.

WINDOWS COMPILE
1. ZIP extract karein. MetaEditor mein Jenvu EA.mq5 kholein, F7 dabayein.
2. Zero errors confirm karein; Jenvu EA.ex5 banegi.
3. MT5 > Options > Expert Advisors > WebRequest URLs: https://jenvu.com

DEMO TEST — LIVE SE PEHLE
- Purana M15 bot hata dein (open trades ka khayal rakhein).
- EURUSD, XAUUSD, BTCUSD teeno H1 charts par attach karein, MyIP daalein.
- M15 / dusre pair par attach karke refusal check karein.
- Strategy Tester: H1, "Every tick based on real ticks"; entries, SL, swing exit
  aur 3R TP Journal mein dekhein. Tester mein license/news alag behave karte hain.
- 60–90 sec baad Bot Usage par Running, balance aur trades check karein.
- Candle 1 entry ke baad Candle 2 duplicate na ho; neutral Candle 1 ke baad valid
  Candle 2 par ek entry ho; wick retake / no confirmation par entry na ho.
  Reattach ke baad traded swing dobara execute na ho. Native checks broker
  order fills, terminal global-variable durability ya MT5 compilation certify nahi karte.

ZAROORI
Pichle 7-din ke results hourly-data simulation thay, MT5 verified nahi.
Koi win rate, profit ya "no loss" guaranteed nahi. Spread, slippage aur broker
execution nateeja badal sakte hain.
