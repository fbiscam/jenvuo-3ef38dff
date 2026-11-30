JENVU EA v7.23 — OWNER SOURCE PACKAGE (EX5 NAHI)
================================================
Is package mein updated MQ5 source hai; naya compiled EX5 nahi hai.
Yahan MetaEditor/MT5 available nahi tha. Native checks MT5 compilation,
real-tick backtest ya live profitability certify nahi karte.
Customer download ko is source package se replace nahi kiya gaya.

IS UPDATE MEIN
- Sirf M15 chart par attachment; dusre timeframe par Alert + INIT_FAILED.
- H1 trend data background mein; H1 chart kholna zaroori nahi.
- License request mein canonical mt5_account; service legacy account bhi
  accept karti hai. Real caller IP aur account binding checks barqarar.
- HTTP 200 ko verified nahi maana: valid:true + known plan zaroori hai.
  Refusal par Pro default nahi dikhaya jata aur nayi entries blocked hain.
- Har 60 seconds account number, balance, equity, day P&L, owned open
  trades/lots aur start/stop session website ko bheje jate hain.
- Verified plan par attach Alert aur chart HUD.
- 24-hour grace sirf pehle verified running session ke service outage par;
  explicit refusal par grace nahi. Yeh cache memory mein hai, disk par nahi.
- Inputs: MyIP aur InpMagic. Trading settings ka full redesign nahi hua.

WINDOWS COMPILATION
1. Extract the ZIP: Jenvu EA.mq5, Jenvu EURUSD 15M.set, README_INSTALL.txt only.
2. Open Jenvu EA.mq5 in Windows MetaEditor and press F7.
3. Confirm zero errors and review warnings; the output is Jenvu EA.ex5.
4. Demo-test v7.23, then send the compiled EX5 for customer release.
   The existing customer v7.22 download remains unchanged until then.

V7.23 CHANGE
- Entry breakeven is completely removed: neither +5 pips nor TP1 moves SL.
- Original structural SL remains: minimum 8 pips; reject setups above 12 pips.
- Three orders keep 8 / 14 / 20 pip TPs. H1 trend filter remains internal.
- Existing 2-loss lock, 4.0% daily loss floor, 30-minute cooldown, sessions,
  news shield, Friday 18:00 UTC flat, license and telemetry are unchanged.
- Emergency/day-target/Friday exits still close trades before SL/TP when due.
- Removing breakeven can increase losses; profits and fills are not guaranteed.

DEMO VERIFICATION — LIVE/CUSTOMER USE SE PEHLE
- Website changes publish hone ke baad live jenvu.com ko naya code milega.
- MT5 Options > Expert Advisors > WebRequest URLs mein https://jenvu.com.
- Purane bot instances ko safely remove karein; open trades ka khayal rakhein.
- Naya EX5 MQL5/Experts mein copy karein; EUR/USD M15 demo chart par
  attach karein. MyIP website ke registered public IP jaisa ho.
- InpMagic apne bot ka number rakhein; Algo Trading enable karein.
- Alert/HUD par License verified aur sahi plan (Ultra account: Ultra 6%)
  confirm karein. WebRequest failure ko verified nahi maana jana chahiye.
- 60–90 seconds baad JX Bot par account number aur Bot Usage par Running,
  balance, equity aur open trades/lots ka real readback check karein.
- EA remove karke OFF reason check karein; internet loss mein ~3 minutes
  baad website OFF samajhti hai, turant nahi.
- H1/M5 chart par attach karke refusal check karein.
- IP mismatch, revoked license, restart aur failed requests test karein.

ABHI UNVERIFIED
Is updated EA ko MetaEditor mein compile ya MT5 mein run nahi kiya gaya.
News calendar, UTC rollover, cluster strike accounting, SL/TP execution,
broker stop/volume rules aur restart protection ko owner demo/real-tick
MT5 tests mein verify kare. Yeh package complete trading audit ka proof nahi.
Offline Strategy Tester licensing bypass is version mein add nahi kiya.
$200/week, zero-loss ya koi win rate guaranteed/verified nahi hai.
