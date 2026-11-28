// Jenvu EA v6.00 - approved EURUSD M15 source (NOT a customer EX5).
// Three 0.12-lot hedging positions; original closed-candle MA signal.
// Native tests execute these predicates/runtime functions, not MT5 fills.
#property copyright "Jenvu"
#property link "https://jenvu.com"
#property version "6.00"
#property description "EURUSD M15: 3 x 0.12, 15-pip TP, structural SL, +5-pip BE, 4% floor, two-losing-cluster stop."
#include <Trade\Trade.mqh>

input string MyIP = "";       // Registered PC/VPS IP (not a license key)
input long InpMagic = 9244;   // Unique EA order identifier
// Fixed settings are hidden in Inputs, NOT secret in this readable source.
const double FixedLot=0.12, TakeProfitPips=15.0;
const int ClusterSize=3, StructLookback=50;
const double MinStopPips=7.5, MaxStopPips=8.5;
const double DailyDrawdownPct=4.0, BETriggerPips=5.0, BELockPips=0.5;
const double MaxSpreadPips=1.5, MaxEmaDistancePips=15.0;
const int MaxLossStreak=2, NewsWindowMin=45;
const double TesterTargetPct=2.0; // explicit offline Pro assumption
string LicenseUrl="https://jenvu.com/api/public/licenses/validate";
string ReportUrl="https://jenvu.com/api/public/licenses/report";
CTrade trade;
int hMA=INVALID_HANDLE,hRSI=INVALID_HANDLE,hH1Fast=INVALID_HANDLE,hH1Slow=INVALID_HANDLE;
int hH1RSI=INVALID_HANDLE,hM15Fast=INVALID_HANDLE,hM15Slow=INVALID_HANDLE,hATR=INVALID_HANDLE;
bool g_licensed=false,g_newsReady=false,g_historyDirty=true,g_historyReady=false,g_initialized=false;
datetime g_lastBar=0,g_lastNewsLoad=0,g_lastLicense=0,g_lastReport=0;
datetime g_news[];
double g_targetPct=0,g_targetUsd=0,g_rangeHigh=0,g_rangeLow=0;
int g_lossStreak=0,g_clustersToday=0;
string g_licenseWhy="",g_plan="",g_status="Waiting for fresh M15 candle";

// BEGIN PURE RULES - compiled directly by native regression tests.
bool CanEnter(bool tester,bool licensed,bool hasIp) { return tester || (licensed && hasIp); }
int MaSignal(double close,double ma) { return close>0 && ma>0 ? (close>ma?1:close<ma?-1:0) : 0; }
bool SessionAllowed(int minute)
{
 return minute>=0 && minute<1440 && (minute<375 || (minute>=450 && minute<720) || (minute>=810 && minute<1080) || minute>=1380);
}
bool WeekendBlocked(int day,int minute) { return day==6 || day==0 || (day==5 && minute>=1080); }
bool NewsBlockedAt(long now,long release) { return now>=release-2700 && now<=release+2700; }
bool MustBreak(double peak,double equity) { return peak>0 && equity<=peak*(1.0-DailyDrawdownPct/100.0); }
double DailyTargetAmount(double start,double pct,double usd) { return start>0 ? (usd>0?usd:start*pct/100.0) : 0; }
bool MustTakeProfit(double start,double equity,double pct,double usd)
{
 double target=DailyTargetAmount(start,pct,usd);
 return target>0 && equity-start>=target;
}
int NextLossStreak(int streak,double net) { return net<0?streak+1:0; }
bool LossStop(int streak) { return streak>=MaxLossStreak; }
bool ExactLotAllowed(double minLot,double maxLot,double step)
{
 return step>0 && FixedLot>=minLot && FixedLot<=maxLot && MathAbs(FixedLot/step-MathRound(FixedLot/step))<1e-7;
}
bool SpreadAllowed(double bid,double ask,double pip)
{
 return pip>0 && bid>0 && ask>=bid && (ask-bid)/pip<=MaxSpreadPips+1e-8;
}
bool RangeAllows(int dir,double price,double low,double high)
{
 if(high<=low || price<=0)return false;
 double fraction=(price-low)/(high-low);
 return dir==1 ? fraction<0.8-1e-9 : dir==-1 && fraction>0.2+1e-9;
}
bool TrendAllows(int dir,double closeH1,double fastH1,double slowH1,double rsiH1,double closeM15,double fastM15,double slowM15)
{
 if(closeH1<=0 || fastH1<=0 || slowH1<=0 || closeM15<=0 || fastM15<=0 || slowM15<=0)return false;
 return dir==1 ? fastH1>slowH1 && closeH1>fastH1 && closeH1>slowH1 && rsiH1>52 && fastM15>slowM15 && closeM15>slowM15
               : dir==-1 && fastH1<slowH1 && closeH1<fastH1 && closeH1<slowH1 && rsiH1<48 && fastM15<slowM15 && closeM15<slowM15;
}
bool AntiExhaustion(double price,double ema,double rsi,double pip)
{
 return pip>0 && ema>0 && price>0 && rsi>=30 && rsi<=70 && MathAbs(price-ema)/pip<=MaxEmaDistancePips+1e-8;
}
bool CandleQuality(int dir,double open,double close,double high,double low,double atr,double ma)
{
 double range=high-low,body=MathAbs(close-open);
 if(range<=0 || atr<=0 || ma<=0 || body/range<0.35 || range>2.5*atr)return false;
 if(dir==1)return close>open && (high-MathMax(open,close))/range<0.60 && close-ma<=1.5*atr;
 return dir==-1 && close<open && (MathMin(open,close)-low)/range<0.60 && ma-close<=1.5*atr;
}
bool ConfirmedSwingPivot(bool buy,double pivot,double newer1,double newer2,double older1,double older2)
{
 return pivot>0 && (buy ? pivot<newer1 && pivot<newer2 && pivot<older1 && pivot<older2
                       : pivot>newer1 && pivot>newer2 && pivot>older1 && pivot>older2);
}
bool StopAllowed(int dir,double price,double sl,double pip,double minimum)
{
 double distance=dir==1?price-sl:dir==-1?sl-price:0;
 return sl>0 && pip>0 && distance>=minimum && distance/pip>=MinStopPips-1e-8 && distance/pip<=MaxStopPips+1e-8;
}
bool BETriggered(int dir,double open,double bid,double ask,double pip)
{
 return pip>0 && (dir==1?(bid-open)/pip:(open-ask)/pip)>=BETriggerPips-1e-8;
}
double BEPrice(int dir,double open,double pip) { return open+dir*BELockPips*pip; }
bool ImprovesStop(int dir,double prior,double next) { return prior==0 || (dir==1?next>prior:next<prior); }
// END PURE RULES

double Pip() { return (_Digits==3 || _Digits==5)?_Point*10.0:_Point; }
// Offline tester assumes broker historical timestamps are UTC. Live uses GMT.
datetime NowUtc() { return MQLInfoInteger(MQL_TESTER)?TimeCurrent():TimeGMT(); }
string Scope() { return "JV6_"+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN))+"_"+IntegerToString(InpMagic)+"_"+_Symbol; }
string DayKey() { MqlDateTime d;TimeToStruct(NowUtc(),d);return StringFormat("%04d%02d%02d",d.year,d.mon,d.day); }
string AccountDay(string kind) { return "JV6_"+kind+"_"+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN))+"_"+DayKey(); }
string GvLock() { return AccountDay("LOCK"); }
double DayStart()
{
 string key=AccountDay("START");
 if(!GlobalVariableCheck(key)) { GlobalVariableSet(key,AccountInfoDouble(ACCOUNT_BALANCE));GlobalVariablesFlush(); }
 return GlobalVariableGet(key);
}
double DayPeak()
{
 string key=AccountDay("PEAK");double start=DayStart(),balance=AccountInfoDouble(ACCOUNT_BALANCE);
 if(!GlobalVariableCheck(key))GlobalVariableSet(key,start);
 double peak=GlobalVariableGet(key);
 if(balance>peak) { peak=balance;GlobalVariableSet(key,peak);GlobalVariablesFlush(); }
 return peak;
}
bool DayLocked() { return GlobalVariableCheck(GvLock()); }
void LockDay(int reason) { GlobalVariableSet(GvLock(),reason);GlobalVariablesFlush(); }
bool PendingClose() { return GlobalVariableCheck(Scope()+"_CLOSE"); }
void ArmClose() { GlobalVariableSet(Scope()+"_CLOSE",1);GlobalVariablesFlush(); }
int OpenCount(bool symbolOnly=false)
{
 int count=0;
 for(int i=PositionsTotal()-1;i>=0;i--) {
   if(PositionGetTicket(i)==0 || PositionGetInteger(POSITION_MAGIC)!=InpMagic)continue;
   if(!symbolOnly || PositionGetString(POSITION_SYMBOL)==_Symbol)count++;
 }
 return count;
}
bool AnySymbolPosition()
{
 for(int i=PositionsTotal()-1;i>=0;i--)if(PositionGetTicket(i)>0 && PositionGetString(POSITION_SYMBOL)==_Symbol)return true;
 return false;
}
void CloseAllMine()
{
 for(int i=PositionsTotal()-1;i>=0;i--) {
   ulong ticket=PositionGetTicket(i);
   if(ticket==0 || PositionGetInteger(POSITION_MAGIC)!=InpMagic)continue;
   trade.SetTypeFillingBySymbol(PositionGetString(POSITION_SYMBOL));
   if(!trade.PositionClose(ticket) || trade.ResultRetcode()!=TRADE_RETCODE_DONE)
      Print("Jenvu: close pending ",ticket," retcode ",trade.ResultRetcode());
 }
 trade.SetTypeFillingBySymbol(_Symbol);
}
bool EnforceDailyLimits(double start,double equity)
{
 // Evaluate equity before close retries, signal checks and licensing.
 if(!DayLocked()) {
   if(MustBreak(DayPeak(),equity))LockDay(2);
   else if(MustTakeProfit(start,equity,g_targetPct,g_targetUsd))LockDay(1);
 }
 if(!DayLocked())return false;
 CloseAllMine();return true;
}

// Lookup only fully confirmed pre-entry pivots. Two newer closed candles
// must exist BEFORE the signal entry. Never move the stop after opening.
double PreEntrySwing(bool buy,datetime entryTime)
{
 int entryShift=iBarShift(_Symbol,PERIOD_M15,entryTime,false);
 if(entryShift<0)return 0;
 int bars=Bars(_Symbol,PERIOD_M15),first=entryShift+3,last=MathMin(first+StructLookback-1,bars-3);
 for(int shift=first;shift<=last;shift++) {
   double pivot=buy?iLow(_Symbol,PERIOD_M15,shift):iHigh(_Symbol,PERIOD_M15,shift);
   double n1=buy?iLow(_Symbol,PERIOD_M15,shift-1):iHigh(_Symbol,PERIOD_M15,shift-1);
   double n2=buy?iLow(_Symbol,PERIOD_M15,shift-2):iHigh(_Symbol,PERIOD_M15,shift-2);
   double o1=buy?iLow(_Symbol,PERIOD_M15,shift+1):iHigh(_Symbol,PERIOD_M15,shift+1);
   double o2=buy?iLow(_Symbol,PERIOD_M15,shift+2):iHigh(_Symbol,PERIOD_M15,shift+2);
   if(ConfirmedSwingPivot(buy,pivot,n1,n2,o1,o2))return pivot;
 }
 return 0;
}
bool ReadValue(int handle,double &value)
{
 double buffer[1];
 if(handle==INVALID_HANDLE || CopyBuffer(handle,0,1,1,buffer)!=1 || !MathIsValidNumber(buffer[0]) || buffer[0]==EMPTY_VALUE)return false;
 value=buffer[0];return true;
}
void ReadRange()
{
 g_rangeHigh=0;g_rangeLow=0;
 if(Bars(_Symbol,PERIOD_M15)<21)return;
 for(int i=1;i<=20;i++) {
   double hi=iHigh(_Symbol,PERIOD_M15,i),lo=iLow(_Symbol,PERIOD_M15,i);
   if(hi<=0 || lo<=0 || hi<lo) {g_rangeHigh=0;g_rangeLow=0;return;}
   if(i==1) {g_rangeHigh=hi;g_rangeLow=lo;}else {g_rangeHigh=MathMax(g_rangeHigh,hi);g_rangeLow=MathMin(g_rangeLow,lo);}
 }
}
int ReadSignal()
{
 // Original v4.09 MA signal was close > SMA10, NOT a fresh MA cross.
 double ma=0,rsi=0,fastH1=0,slowH1=0,rsiH1=0,fastM15=0,slowM15=0,atr=0;
 if(!ReadValue(hMA,ma) || !ReadValue(hRSI,rsi) || !ReadValue(hH1Fast,fastH1) || !ReadValue(hH1Slow,slowH1)
    || !ReadValue(hH1RSI,rsiH1) || !ReadValue(hM15Fast,fastM15) || !ReadValue(hM15Slow,slowM15) || !ReadValue(hATR,atr)) {g_status="Indicator history unavailable";return 0;}
 double c=iClose(_Symbol,PERIOD_M15,1),o=iOpen(_Symbol,PERIOD_M15,1),hi=iHigh(_Symbol,PERIOD_M15,1),lo=iLow(_Symbol,PERIOD_M15,1);
 int dir=MaSignal(c,ma);
 if(!TrendAllows(dir,iClose(_Symbol,PERIOD_H1,1),fastH1,slowH1,rsiH1,c,fastM15,slowM15)) {g_status="Trend / momentum gate";return 0;}
 if(!AntiExhaustion(c,fastH1,rsi,Pip())) {g_status="EMA distance / RSI gate";return 0;}
 if(!RangeAllows(dir,c,g_rangeLow,g_rangeHigh)) {g_status="High / low range gate";return 0;}
 if(!CandleQuality(dir,o,c,hi,lo,atr,ma)) {g_status="Closed-candle quality gate";return 0;}
 return dir;
}

// Aggregate complete clusters, not individual orders. Entry commissions,
// swaps, fees and manual/broker exits are attributed by position identifier.
struct ClusterResult { long id;double net;datetime closed;bool open; };
struct ClusterPosition { long id;int cluster;double volume; };
void RefreshClusters()
{
 if(!g_historyDirty)return;
 g_historyReady=false;
 if(!HistorySelect(0,TimeCurrent()))return;
 ClusterResult clusters[];ClusterPosition positions[];
 int deals=HistoryDealsTotal();
 for(int i=0;i<deals;i++) {
   ulong ticket=HistoryDealGetTicket(i);
   if(ticket==0 || HistoryDealGetInteger(ticket,DEAL_ENTRY)!=DEAL_ENTRY_IN || HistoryDealGetInteger(ticket,DEAL_MAGIC)!=InpMagic || HistoryDealGetString(ticket,DEAL_SYMBOL)!=_Symbol)continue;
   string tag=HistoryDealGetString(ticket,DEAL_COMMENT);
   if(StringFind(tag,"JV6|")!=0)continue;
   long id=StringToInteger(StringSubstr(tag,4));if(id<=0)continue;
   int cluster=-1;
   for(int j=0;j<ArraySize(clusters);j++)if(clusters[j].id==id) {cluster=j;break;}
   if(cluster<0) {cluster=ArraySize(clusters);ArrayResize(clusters,cluster+1);clusters[cluster].id=id;clusters[cluster].net=0;clusters[cluster].closed=0;clusters[cluster].open=false;}
   long positionId=HistoryDealGetInteger(ticket,DEAL_POSITION_ID);bool known=false;
   for(int j=0;j<ArraySize(positions);j++)if(positions[j].id==positionId) {known=true;break;}
   if(!known) {int j=ArraySize(positions);ArrayResize(positions,j+1);positions[j].id=positionId;positions[j].cluster=cluster;positions[j].volume=0;}
 }
 for(int i=0;i<deals;i++) {
   ulong ticket=HistoryDealGetTicket(i);if(ticket==0)continue;
   long id=HistoryDealGetInteger(ticket,DEAL_POSITION_ID);int index=-1;
   for(int j=0;j<ArraySize(positions);j++)if(positions[j].id==id) {index=j;break;}
   if(index<0)continue;
   int cluster=positions[index].cluster;
   clusters[cluster].net+=HistoryDealGetDouble(ticket,DEAL_PROFIT)+HistoryDealGetDouble(ticket,DEAL_COMMISSION)+HistoryDealGetDouble(ticket,DEAL_SWAP)+HistoryDealGetDouble(ticket,DEAL_FEE);
   long entry=HistoryDealGetInteger(ticket,DEAL_ENTRY);
   if(entry==DEAL_ENTRY_IN)positions[index].volume+=HistoryDealGetDouble(ticket,DEAL_VOLUME);
   else if(entry==DEAL_ENTRY_OUT || entry==DEAL_ENTRY_OUT_BY) {
     positions[index].volume-=HistoryDealGetDouble(ticket,DEAL_VOLUME);
     clusters[cluster].closed=MathMax(clusters[cluster].closed,(datetime)HistoryDealGetInteger(ticket,DEAL_TIME));
   }
 }
 for(int i=0;i<ArraySize(positions);i++)if(positions[i].volume>1e-8)clusters[positions[i].cluster].open=true;
 // Sort by final closing time; history insertion order is not sufficient.
 for(int i=0;i<ArraySize(clusters);i++)for(int j=i+1;j<ArraySize(clusters);j++)if(clusters[j].closed<clusters[i].closed) {ClusterResult tmp=clusters[i];clusters[i]=clusters[j];clusters[j]=tmp;}
 long offset=(long)TimeCurrent()-(long)NowUtc(),utc=(long)NowUtc(),dayStart=utc-utc%86400;
 g_lossStreak=0;g_clustersToday=0;
 for(int i=0;i<ArraySize(clusters);i++) {
   if(clusters[i].id-offset>=dayStart)g_clustersToday++;
   if(clusters[i].open || clusters[i].closed==0 || (long)clusters[i].closed-offset<dayStart)continue;
   g_lossStreak=NextLossStreak(g_lossStreak,clusters[i].net);
   if(LossStop(g_lossStreak))LockDay(3); // later wins cannot unlock this day
 }
 g_historyDirty=false;g_historyReady=true;
}

void LoadNews()
{
 ArrayResize(g_news,0);g_lastNewsLoad=NowUtc();g_newsReady=false;
 if(MQLInfoInteger(MQL_TESTER)) {g_newsReady=true;return;}
 string currencies[]={"USD","EUR"};bool ok=true;
 for(int c=0;c<2;c++) {
   MqlCalendarValue values[];
   int count=CalendarValueHistory(values,TimeTradeServer()-3600,TimeTradeServer()+3*86400,NULL,currencies[c]);
   if(count<0) {ok=false;continue;}
   for(int i=0;i<count;i++) {
     MqlCalendarEvent event;
     if(!CalendarEventById(values[i].event_id,event)) {ok=false;continue;}
     if(event.importance!=CALENDAR_IMPORTANCE_HIGH)continue;
     // Unspecified/tentative times cannot certify a 45-minute blackout.
     if(event.time_mode!=CALENDAR_TIMEMODE_DATETIME) {ok=false;continue;}
     int j=ArraySize(g_news);ArrayResize(g_news,j+1);g_news[j]=values[i].time;
   }
 }
 g_newsReady=ok;
}
bool NewsBlocksEntry()
{
 if(!g_newsReady || NowUtc()-g_lastNewsLoad>3600)return true;
 for(int i=0;i<ArraySize(g_news);i++)if(NewsBlockedAt((long)TimeTradeServer(),(long)g_news[i]))return true;
 return false;
}
bool ConfigureDailyTarget(string txt)
{
 g_targetPct=0; g_targetUsd=0;
 if(StringFind(txt,"\"plan\":\"pro\"")>=0)g_targetPct=2.0;
 else if(StringFind(txt,"\"plan\":\"elite\"")>=0)g_targetPct=4.0;
 else if(StringFind(txt,"\"plan\":\"ultra\"")>=0)g_targetPct=6.0;
 else if(StringFind(txt,"\"plan\":\"free\"")>=0)g_targetUsd=10.0;
 else return false;
 g_plan=g_targetUsd>0?"Free":g_targetPct==2?"Pro":g_targetPct==4?"Elite":"Ultra";
 return true;
}

bool CheckLicense()
  {
   if(MQLInfoInteger(MQL_TESTER)) { g_targetPct=TesterTargetPct; g_targetUsd=0; g_plan="Offline Pro"; Print("Jenvu EA: offline Strategy Tester uses Pro 2% daily target; license check skipped."); return true; }
   if(StringLen(MyIP)<7 || StringFind(MyIP,"\"")>=0 || StringFind(MyIP,"\\")>=0) return false;
   g_lastLicense=NowUtc();
   string acc = IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN));
   string body = "{\"ip\":\"" + MyIP + "\",\"mt5_account\":\"" + acc + "\"}";
   char post[], res[]; string hdr;
   StringToCharArray(body, post, 0, StringLen(body), CP_UTF8);
   ResetLastError();
   int code = WebRequest("POST", LicenseUrl, "Content-Type: application/json\r\n", 8000, post, res, hdr);
   if(code == -1) { g_licenseWhy="WebRequest blocked: add https://jenvu.com in Tools > Options > Expert Advisors."; Print("JX Bot: license server not reachable. Add https://jenvu.com in Tools > Options > Expert Advisors > Allow WebRequest."); return false; }
   string txt = CharArrayToString(res, 0, WHOLE_ARRAY, CP_UTF8);
   g_licenseWhy="IP not registered on jenvu.com or plan inactive.";
   bool ok = code==200 && StringFind(txt, "\"valid\":true") >= 0;
   if(ok)ok=ConfigureDailyTarget(txt);
   Print("JX Bot license: ", ok ? "VALID" : "INVALID", " (MT5 account ", acc, ")");
   if(!ok)
     {
      if(StringFind(txt, "account_mismatch") >= 0) { g_licenseWhy="IP already used by another MT5 account."; Print("JX Bot: this IP is already used by another MT5 account. One IP = one account."); }
      else if(StringFind(txt, "ip_mismatch") >= 0) { g_licenseWhy="MyIP does not match this PC/VPS real IP."; Print("JX Bot: MyIP does not match this PC/RDP real IP. Update it on jenvu.com."); }
      else if(StringFind(txt, "expired") >= 0) { g_licenseWhy="plan expired."; Print("JX Bot: your license has expired. Renew it at jenvu.com."); }
      else if(StringFind(txt, "not_found") >= 0 || StringFind(txt, "malformed") >= 0) Print("JX Bot: IP not registered. Add this IP on jenvu.com > JX Bot and type it in MyIP.");
      else Print("JX Bot: license check failed (HTTP ", code, ").");
     }
   g_lastLicense = NowUtc();
   return ok;
  }


void ManageBreakeven()
{
 MqlTick tick;if(!SymbolInfoTick(_Symbol,tick))return;
 double minimum=MathMax((double)SymbolInfoInteger(_Symbol,SYMBOL_TRADE_STOPS_LEVEL),(double)SymbolInfoInteger(_Symbol,SYMBOL_TRADE_FREEZE_LEVEL))*_Point;
 for(int i=PositionsTotal()-1;i>=0;i--) {
   ulong ticket=PositionGetTicket(i);
   if(ticket==0 || PositionGetInteger(POSITION_MAGIC)!=InpMagic || PositionGetString(POSITION_SYMBOL)!=_Symbol)continue;
   int dir=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY?1:-1;
   double open=PositionGetDouble(POSITION_PRICE_OPEN);
   string armed=Scope()+"_BE_"+IntegerToString(PositionGetInteger(POSITION_IDENTIFIER));
   if(BETriggered(dir,open,tick.bid,tick.ask,Pip()) && !GlobalVariableCheck(armed)) {GlobalVariableSet(armed,1);GlobalVariablesFlush();}
   if(!GlobalVariableCheck(armed))continue;
   double sl=NormalizeDouble(BEPrice(dir,open,Pip()),_Digits),prior=PositionGetDouble(POSITION_SL),tp=PositionGetDouble(POSITION_TP);
   if(!ImprovesStop(dir,prior,sl))continue;
   // If a rejected modification was armed and the quote already crossed
   // the floor, request close rather than silently discard the protection.
   if(dir==1?tick.bid<=sl:tick.ask>=sl) {ArmClose();CloseAllMine();return;}
   if((dir==1?tick.bid-sl:sl-tick.ask)<=minimum)continue; // retry next tick
   if(!trade.PositionModify(ticket,sl,tp) || trade.ResultRetcode()!=TRADE_RETCODE_DONE)Print("Jenvu: BE modification pending ",ticket);
 }
}
void OpenCluster(int dir,datetime bar,double sl)
{
 // Claim the signal persistently before sending ANY order. Never refill or
 // retry entry after failure/restart; only close retries are allowed.
 string used=Scope()+"_SIGNAL";
 if(GlobalVariableCheck(used) && GlobalVariableGet(used)>=(double)bar)return;
 GlobalVariableSet(used,(double)bar);GlobalVariablesFlush();
 string tag="JV6|"+IntegerToString((long)bar);
 for(int i=0;i<ClusterSize;i++) {
   MqlTick tick;bool quote=SymbolInfoTick(_Symbol,tick);
   double price=dir==1?tick.ask:tick.bid;
   double minimum=(double)SymbolInfoInteger(_Symbol,SYMBOL_TRADE_STOPS_LEVEL)*_Point;
   if(!quote || !SpreadAllowed(tick.bid,tick.ask,Pip()) || !StopAllowed(dir,price,sl,Pip(),minimum)
      || !RangeAllows(dir,price,g_rangeLow,g_rangeHigh) || DayLocked() || PendingClose()
      || EnforceDailyLimits(DayStart(),AccountInfoDouble(ACCOUNT_EQUITY))) {
     if(i>0) {ArmClose();CloseAllMine();}return;
   }
   double tp=NormalizeDouble(price+dir*TakeProfitPips*Pip(),_Digits);
   if(TakeProfitPips*Pip()<minimum) {if(i>0) {ArmClose();CloseAllMine();}return;}
   bool sent=dir==1?trade.Buy(FixedLot,_Symbol,price,sl,tp,tag):trade.Sell(FixedLot,_Symbol,price,sl,tp,tag);
   if(!sent || trade.ResultRetcode()!=TRADE_RETCODE_DONE) {
     g_status="Cluster rejected - closing partial fills";ArmClose();CloseAllMine();g_historyDirty=true;return;
   }
   // Reconcile actual filled prices: TP is 15 pips from the fill, not the
   // requested quote; an out-of-band SL after slippage aborts the cluster.
   bool found=false;
   for(int j=PositionsTotal()-1;j>=0;j--) {
     ulong ticket=PositionGetTicket(j);
     if(ticket==0 || PositionGetInteger(POSITION_MAGIC)!=InpMagic || PositionGetString(POSITION_SYMBOL)!=_Symbol || PositionGetString(POSITION_COMMENT)!=tag)continue;
     found=true;double fill=PositionGetDouble(POSITION_PRICE_OPEN);
     double actualTp=NormalizeDouble(fill+dir*TakeProfitPips*Pip(),_Digits);
     if(!StopAllowed(dir,fill,sl,Pip(),minimum) || MathAbs(PositionGetDouble(POSITION_VOLUME)-FixedLot)>1e-8
        || (MathAbs(PositionGetDouble(POSITION_TP)-actualTp)>_Point/2 && (!trade.PositionModify(ticket,sl,actualTp) || trade.ResultRetcode()!=TRADE_RETCODE_DONE))) {
       ArmClose();CloseAllMine();g_historyDirty=true;return;
     }
   }
   if(!found || OpenCount(true)!=i+1) {ArmClose();CloseAllMine();g_historyDirty=true;return;}
 }
 g_historyDirty=true;g_status="Trading - cluster open";
}
void SafetyCycle()
{
 if(EnforceDailyLimits(DayStart(),AccountInfoDouble(ACCOUNT_EQUITY)))return;
 MqlDateTime d;TimeToStruct(NowUtc(),d);
 if(WeekendBlocked(d.day_of_week,d.hour*60+d.min)) {
   g_status="Weekend flat";
   if(OpenCount()>0) {ArmClose();CloseAllMine();}
 }
 if(PendingClose()) {
   CloseAllMine();
   if(OpenCount()==0) {GlobalVariableDel(Scope()+"_CLOSE");GlobalVariablesFlush();}
   else return;
 }
 RefreshClusters();
 if(DayLocked()) {CloseAllMine();return;}
 ManageBreakeven();
}
void DrawHud()
{
 string state=g_status;
 if(DayLocked()) {int reason=(int)GlobalVariableGet(GvLock());state=reason==1?"Target reached - paused":reason==2?"4% daily floor - paused":reason==3?"Two losing clusters - paused":"Server stop - paused";}
 MqlDateTime d;TimeToStruct(NowUtc(),d);
 if(!DayLocked() && WeekendBlocked(d.day_of_week,d.hour*60+d.min))state="Weekend flat";
 MqlTick tick;SymbolInfoTick(_Symbol,tick);
 double pnl=AccountInfoDouble(ACCOUNT_EQUITY)-DayStart();
 string text="JENVU EA v6 | EURUSD M15\nLicense: "+(g_licensed?"Verified - "+g_plan:"Refused - "+g_licenseWhy)
   +StringFormat("\nToday's P&L: %+.2f / %.2f %s\nStatus: %s\nSpread: %.2f pips | Loss clusters: %d/2\n20-candle high / low: %.*f / %.*f",pnl,DailyTargetAmount(DayStart(),g_targetPct,g_targetUsd),AccountInfoString(ACCOUNT_CURRENCY),state,(tick.ask-tick.bid)/Pip(),g_lossStreak,_Digits,g_rangeHigh,_Digits,g_rangeLow);
 Comment(text); // multiline native chart HUD, no website simulation
}
void ReportStatus(string event="",string reason="")
{
 if(MQLInfoInteger(MQL_TESTER) || !g_initialized)return;
 int open=0;double lots=0;
 for(int i=PositionsTotal()-1;i>=0;i--)if(PositionGetTicket(i)>0 && PositionGetInteger(POSITION_MAGIC)==InpMagic) {open++;lots+=PositionGetDouble(POSITION_VOLUME);}
 bool target=DayLocked() && (int)GlobalVariableGet(GvLock())==1;
 string body=StringFormat("{\"ip\":\"%s\",\"mt5_account\":\"%s\",\"symbol\":\"%s\",\"balance\":%.2f,\"equity\":%.2f,\"today_profit\":%.2f,\"trades_today\":%d,\"open_trades\":%d,\"open_lots\":%.2f,\"target_hit\":%s,\"event\":\"%s\",\"reason\":\"%s\"}",MyIP,IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)),_Symbol,AccountInfoDouble(ACCOUNT_BALANCE),AccountInfoDouble(ACCOUNT_EQUITY),AccountInfoDouble(ACCOUNT_BALANCE)-DayStart(),g_clustersToday,open,lots,target?"true":"false",event,reason);
 char post[],res[];string headers;StringToCharArray(body,post,0,StringLen(body),CP_UTF8);
 int code=WebRequest("POST",ReportUrl,"Content-Type: application/json\r\n",8000,post,res,headers);
 if(code!=200)return;
 string txt=CharArrayToString(res,0,WHOLE_ARRAY,CP_UTF8);
 if(StringFind(txt,"\"valid\":false")>=0) {g_licensed=false;g_licenseWhy="License report refused";}
 if(StringFind(txt,"\"stop\":true")>=0) {if(!DayLocked())LockDay(4);CloseAllMine();}
}
int OnInit()
{
 if(_Period!=PERIOD_M15 || StringFind(_Symbol,"EURUSD")<0) {Alert("Jenvu: attach to EURUSD M15 (broker suffix allowed).");return INIT_PARAMETERS_INCORRECT;}
 if(InpMagic<=0 || StringLen(Scope()+"_BE_12345678901234567890")>63)return INIT_PARAMETERS_INCORRECT;
 if(AccountInfoInteger(ACCOUNT_MARGIN_MODE)!=ACCOUNT_MARGIN_MODE_RETAIL_HEDGING) {Alert("Jenvu: three separate orders require a hedging account; netting is not supported.");return INIT_FAILED;}
 if(!ExactLotAllowed(SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MIN),SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MAX),SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_STEP))) {Alert("Jenvu: broker cannot execute exactly 0.12 lots. No lot resizing.");return INIT_FAILED;}
 // Plan targets are USD-denominated for Free; do not mislabel other currencies.
 if(AccountInfoString(ACCOUNT_CURRENCY)!="USD") {Alert("Jenvu: this fixed-lot / Free $10 build requires a USD account.");return INIT_FAILED;}
 trade.SetExpertMagicNumber(InpMagic);trade.SetTypeFillingBySymbol(_Symbol);trade.SetAsyncMode(false);
 trade.SetDeviationInPoints(5); // maximum requested tolerance, not a fill guarantee
 bool tester=(bool)MQLInfoInteger(MQL_TESTER);
 if(!tester && (StringLen(MyIP)<7 || StringFind(MyIP,"\"")>=0 || StringFind(MyIP,"\\")>=0)) {Alert("Jenvu: enter your registered IP in MyIP.");return INIT_PARAMETERS_INCORRECT;}
 g_licensed=CheckLicense();
 if(!CanEnter(tester,g_licensed,StringLen(MyIP)>=7)) {Alert("Jenvu: IP NOT VERIFIED - "+g_licenseWhy);Comment("Jenvu License: REFUSED - "+g_licenseWhy);return INIT_FAILED;}
 hMA=iMA(_Symbol,PERIOD_M15,10,0,MODE_SMA,PRICE_CLOSE);hRSI=iRSI(_Symbol,PERIOD_M15,15,PRICE_CLOSE);
 hH1Fast=iMA(_Symbol,PERIOD_H1,50,0,MODE_EMA,PRICE_CLOSE);hH1Slow=iMA(_Symbol,PERIOD_H1,200,0,MODE_EMA,PRICE_CLOSE);
 hH1RSI=iRSI(_Symbol,PERIOD_H1,14,PRICE_CLOSE);hM15Fast=iMA(_Symbol,PERIOD_M15,21,0,MODE_EMA,PRICE_CLOSE);
 hM15Slow=iMA(_Symbol,PERIOD_M15,50,0,MODE_EMA,PRICE_CLOSE);hATR=iATR(_Symbol,PERIOD_M15,14);
 if(hMA==INVALID_HANDLE || hRSI==INVALID_HANDLE || hH1Fast==INVALID_HANDLE || hH1Slow==INVALID_HANDLE || hH1RSI==INVALID_HANDLE || hM15Fast==INVALID_HANDLE || hM15Slow==INVALID_HANDLE || hATR==INVALID_HANDLE)return INIT_FAILED;
 g_initialized=true;g_lastBar=iTime(_Symbol,PERIOD_M15,0);
 DayStart();DayPeak();ReadRange();RefreshClusters();LoadNews();SafetyCycle();DrawHud();EventSetTimer(1);
 if(tester)Print("Jenvu offline tester: Pro 2%; broker timestamps assumed UTC; news NOT replayed. Not a full-rule performance certification.");
 else Alert("Jenvu: IP VERIFIED - "+g_plan+" | EURUSD M15 | magic "+IntegerToString(InpMagic));
 g_lastReport=NowUtc();ReportStatus("start");return INIT_SUCCEEDED;
}
void OnDeinit(const int reason)
{
 EventKillTimer();ReportStatus("stop",IntegerToString(reason));
 int handles[]={hMA,hRSI,hH1Fast,hH1Slow,hH1RSI,hM15Fast,hM15Slow,hATR};
 for(int i=0;i<ArraySize(handles);i++)if(handles[i]!=INVALID_HANDLE)IndicatorRelease(handles[i]);
 if(g_initialized)Comment("");
}
void OnTradeTransaction(const MqlTradeTransaction &trans,const MqlTradeRequest &request,const MqlTradeResult &result)
{
 g_historyDirty=true; // reconstruct idempotently from actual deal history
}
void OnTimer()
{
 SafetyCycle();DrawHud(); // Friday exits work on timer too; failed closes retry
 if(NowUtc()-g_lastNewsLoad>=1800)LoadNews();
 if(NowUtc()-g_lastLicense>=6*3600) {g_licensed=CheckLicense();if(!g_licensed)Alert("Jenvu: license refused - new entries paused. Safety exits remain active.");}
 if(NowUtc()-g_lastReport>=60) {g_lastReport=NowUtc();ReportStatus();}
}
void OnTick()
{
 // Consume the bar immediately, even while locked, unlicensed or closing.
 datetime bar=iTime(_Symbol,PERIOD_M15,0);
 bool fresh=bar>0 && bar!=g_lastBar;if(fresh)g_lastBar=bar;
 bool wasClosing=PendingClose();
 SafetyCycle();
 if(fresh)ReadRange();
 if(!fresh || wasClosing || PendingClose() || DayLocked()) {DrawHud();return;}
 // first observed tick only; never pretend fill == exact historical open
 MqlDateTime d;TimeToStruct(NowUtc(),d);int minute=d.hour*60+d.min;
 if(WeekendBlocked(d.day_of_week,minute))g_status="Weekend flat";
 else if(!SessionAllowed(minute))g_status="Outside entry sessions";
 else if(!CanEnter((bool)MQLInfoInteger(MQL_TESTER),g_licensed,StringLen(MyIP)>=7))g_status="License refused";
 else if(!g_historyReady)g_status="Trade history unavailable";
 else if(AnySymbolPosition())g_status="Cluster / other position already open";
 else if(NewsBlocksEntry())g_status="High-impact news / calendar unavailable";
 else {
   MqlTick tick;
   if(!SymbolInfoTick(_Symbol,tick) || !SpreadAllowed(tick.bid,tick.ask,Pip()))g_status="Spread gate";
   else {
     int dir=ReadSignal();
     if(dir!=0) {
       double price=dir==1?tick.ask:tick.bid;
       double sl=NormalizeDouble(PreEntrySwing(dir==1,bar),_Digits);
       double minimum=(double)SymbolInfoInteger(_Symbol,SYMBOL_TRADE_STOPS_LEVEL)*_Point;
       if(!StopAllowed(dir,price,sl,Pip(),minimum))g_status="Structural SL outside 7.5-8.5 pips";
       else if(!RangeAllows(dir,price,g_rangeLow,g_rangeHigh))g_status="Executable-price range gate";
       else OpenCluster(dir,bar,sl);
     }
   }
 }
 DrawHud();
}
double OnTester()
{
 double count=TesterStatistics(STAT_TRADES),profit=TesterStatistics(STAT_PROFIT),dd=TesterStatistics(STAT_EQUITY_DD);
 PrintFormat("Jenvu MT5 tester: closed orders %.0f | net %.2f | equity DD %.2f | Pro 2%% assumption; UTC broker time assumption; historical news NOT replayed",count,profit,dd);
 return dd>0?profit/dd:profit;
}
