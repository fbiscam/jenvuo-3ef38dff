JENVU EA v8.00 — H1 SWING ENGINE — OWNER SOURCE PACKAGE (EX5 NAHI)
==================================================================
Is package mein sirf MQ5 source, preset aur yeh README hai. Compiled EX5 nahi.
MetaEditor yahan available nahi; logic checks MT5 compile ya backtest nahi hain.
Customer download (v7.24) tab tak nahi badlega jab tak aap compile + demo test na karein.

KYA HAI
- Sirf H1 chart, sirf EURUSD / XAUUSD / BTCUSD (GOLD naam bhi chalega).
  Koi aur timeframe ya pair: Alert + attach refused.
- High/Low: Bar 2 pichli 7 candles se upar/neeche, Bar 1 close hote hi confirm
  (Bar 1 reverse close kare). Pichle opposite swing se kam az kam 1.2 ATR.
- Entry: Liquidity sweep (10 candles ka high/low liya, wapas andar close) YA
  Price action (Pin rejection / Engulfing / Strong reversal, 55% control).
  Dono mein se ek kaafi hai. Entry agli candle ke open par, 1 hi order.
- SL: wick ke peeche — EUR 2 pips, Gold $0.50, BTC $20. Minimum fasla EUR 8 pips,
  Gold $2.50, BTC $150 (broker stops level + spread bhi dekhta hai).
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

ZAROORI
Pichle 7-din ke results hourly-data simulation thay, MT5 verified nahi.
Koi win rate, profit ya "no loss" guaranteed nahi. Spread, slippage aur broker
execution nateeja badal sakte hain.
