JENVU TERMINAL COPIER v T1.00 — OWNER SOURCE (EX5 NAHI)
=====================================================
Yeh EA khud koi strategy nahi chalata. Jenvu Terminal par Gold 30M ki jo trade
confirm hoti hai, yeh wohi trade aapke MT5 account par lagata aur manage karta hai.
ABHI COMPILE AUR DEMO TEST NAHI HUA — pehle demo account par check karein.

SETUP
1. MetaEditor mein "Jenvu Terminal Copier.mq5" open karke Compile (F7) karein.
2. MT5: Tools > Options > Expert Advisors > "Allow WebRequest for listed URL"
   mein https://jenvu.com add karein.
3. jenvu.com dashboard ke Bot page par apni IP register karein (paid plan zaroori).
4. EA ko XAUUSD (Gold) chart par attach karein, AutoTrading ON.
   Inputs: MyIP (wohi registered IP), Magic Number, Lot size (default 0.05).

KAAM KAISE KARTA HAI
- Har 5 second Jenvu se latest Terminal trade poochta hai (website har minute
  refresh karti hai, is liye entry candle close ke ~1 minute ke andar aati hai).
- Entry sirf tab: trade Terminal par open ho, session pause (12-3 PM, 12-6 AM PKT),
  weekly-open wait aur high-impact USD news (30 min pehle/baad) mein na ho,
  confirm hue 5 minute se zyada na hue hon, aur broker price Terminal entry se
  0.5R se zyada door na ho. Warna trade skip.
- SL: Terminal ke SL jitna hi faasla, aapki broker fill price se.
- +1R: 70% close, baqi 30% ka SL entry par. +2R: SL +1R par, +3R: +2R ... SL kabhi
  peeche nahi jata. Lot itna chota ho ke split na ho sake to sirf SL move hota hai
  (0.01 lot split nahi hota; 0.05 par 0.03 close / 0.02 baqi).
- Terminal par exit (fresh swing, opposite entry, SL/breakeven/trailing) aaye ya
  nayi Terminal trade aaye to yeh apni trade close kar deta hai. Close decide ho
  jaye to retry hota rehta hai; wohi trade dobara open nahi hoti.
- Sirf apni Magic Number wali Gold trades ko chhuta hai; manual trades ko nahi.
- Internet/website band ho: nayi entry nahi; open trade ka broker SL laga rehta hai
  aur +1R/+2R steps broker price se chalte rehte hain.

YAAD RAKHEIN
- Broker ki price, spread, commission aur slippage Terminal feed se alag hoti hai,
  is liye result Signals page se exact match nahi karega. Profit ki koi guarantee nahi.
- PC/VPS aur MT5 khula rehna zaroori hai.
- Live behaviour website Publish hone ke baad hi shuru hoga.
