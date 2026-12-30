#property copyright "Copyright 2026 Jenvu"
#property link "https://jenvu.com"
#property version "1.00"
#property description "Jenvu Gold M30 Terminal strategy — compile and demo-test before live use"
#include <Trade\Trade.mqh>
#include <Trade\PositionInfo.mqh>
#include "Jenvu M30 Engine.mqh"
input group "=== Jenvu Gold M30 ==="
input string MyIP = "";
input ulong InpMagic = 193030;
#define EA_VERSION "m30-1.00"
#define M30_LOT 0.05
CTrade m_trade;
CPositionInfo m_position;
bool g_license_verified=false,g_license_pending=false,g_report_started=false,g_initialized=false,g_target_hit=false;
string g_registered_ip="",g_license_plan="Checking",g_status="Initializing";
datetime g_last_license_check=0,g_last_license_attempt=0,g_last_report_attempt=0,g_last_bar=0;
bool IsKnownPlan(string p){return p=="free"||p=="pro"||p=="elite"||p=="ultra"||p=="premium"||p=="vip";}
bool ValidPlanTarget(string p,double pct){return IsKnownPlan(p)&&(p=="free"?pct==0:pct>=0.1&&pct<=2);}
bool IsReportDue(long now,long last){return last==0||now-last>=60;}
bool LicenseAttemptDue(long now,long last,bool force){return force||last==0||now-last>=60;}
bool RetryLicenseRequest(int status,bool serverError,bool permission){return !permission&&(status==-1||status==429||status>=500||(status==200&&serverError));}
bool CanUseCachedLicense(long now,long last,bool retryable){return retryable&&last>0&&now>=last&&now-last<86400;}
string Scope(string what){
  string scope=AccountInfoString(ACCOUNT_SERVER)+":"+_Symbol+":"+(string)InpMagic;uint hash=2166136261;
  for(int i=0;i<StringLen(scope);i++)hash=(hash^StringGetCharacter(scope,i))*16777619;
  return StringFormat("JM_%I64d_%u_%s",AccountInfoInteger(ACCOUNT_LOGIN),hash,what);
}
string State(ulong id,string what){return Scope((string)id+"_"+what);}
double ReadState(ulong id,string what,double fallback){string key=State(id,what);return GlobalVariableCheck(key)?GlobalVariableGet(key):fallback;}
void SaveState(ulong id,string what,double value){GlobalVariableSet(State(id,what),value);}
bool Owned(){return m_position.Symbol()==_Symbol&&m_position.Magic()==InpMagic;}
int CountOpenPositions(){int n=0;for(int i=PositionsTotal()-1;i>=0;i--)if(m_position.SelectByIndex(i)&&Owned())n++;return n;}
double GetFloatingProfit(){double v=0;for(int i=PositionsTotal()-1;i>=0;i--)if(m_position.SelectByIndex(i)&&Owned())v+=m_position.Profit()+m_position.Swap();return v;}
double GetTodayClosedProfit(){
  MqlDateTime d;TimeGMT(d);d.hour=0;d.min=0;d.sec=0;
  HistorySelect(StructToTime(d)+(TimeCurrent()-TimeGMT()),TimeCurrent()+60);double profit=0;
  for(int i=0;i<HistoryDealsTotal();i++){ulong t=HistoryDealGetTicket(i);
    if(t==0||HistoryDealGetInteger(t,DEAL_MAGIC)!=(long)InpMagic||HistoryDealGetString(t,DEAL_SYMBOL)!=_Symbol)continue;
    profit+=HistoryDealGetDouble(t,DEAL_PROFIT)+HistoryDealGetDouble(t,DEAL_SWAP)+HistoryDealGetDouble(t,DEAL_COMMISSION)+HistoryDealGetDouble(t,DEAL_FEE);
  }return profit;
}
void LatchCloseAll(string reason){
  GlobalVariableSet(Scope("server_stop"),(double)(TimeGMT()/86400));
  g_status=reason;for(int i=PositionsTotal()-1;i>=0;i--)if(m_position.SelectByIndex(i)&&Owned())SaveState((ulong)m_position.Identifier(),"close",1);
  GlobalVariablesFlush();
}
string CompactJson(string value)
{
   StringReplace(value, " ", "");
   StringReplace(value, "\r", "");
   StringReplace(value, "\n", "");
   StringReplace(value, "\t", "");
   return value;
}

bool JsonTrue(string json, string key)
{
   string token = "\"" + key + "\":true";
   int at = StringFind(json, token);
   if(at < 0) return false;
   int end = at + StringLen(token);
   string delimiter = StringSubstr(json, end, 1);
   return delimiter == "," || delimiter == "}";
}

string JsonText(string json, string key)
{
   string token = "\"" + key + "\":\"";
   int start = StringFind(json, token);
   if(start < 0) return "";
   start += StringLen(token);
   int end = StringFind(json, "\"", start);
   return end < 0 ? "" : StringSubstr(json, start, end - start);
}

double JsonNumber(string json, string key)
{
   string token = "\"" + key + "\":";
   int start = StringFind(json, token);
   if(start < 0) return -1.0;
   start += StringLen(token);
   int end = start;
   while(end < StringLen(json))
   {
      string c = StringSubstr(json, end, 1);
      if(c == "," || c == "}") break;
      if(StringFind("0123456789.", c) < 0) return -1.0;
      end++;
   }
   if(end == start) return -1.0;
   return StringToDouble(StringSubstr(json, start, end - start));
}

void CheckLicenseAndUpdatePlan(bool force = false)
{
   g_registered_ip = MyIP;
   StringTrimLeft(g_registered_ip);
   StringTrimRight(g_registered_ip);
   if(StringLen(g_registered_ip) < 7)
   {
      g_license_verified = false;
      g_license_pending = false;
      g_license_plan = "Unregistered (Set MyIP)";
      return;
   }
   datetime now = TimeGMT();
   if(!LicenseAttemptDue((long)now, (long)g_last_license_attempt, force)) return;
   g_last_license_attempt = now;
   g_license_pending = false;

   string url = "https://jenvu.com/api/public/licenses/validate";
   string headers = "Content-Type: application/json\r\n";
   string postData = StringFormat("{\"ip\":\"%s\",\"mt5_account\":\"%I64d\",\"ea_version\":\"%s\",\"symbol\":\"%s\"}", g_registered_ip, AccountInfoInteger(ACCOUNT_LOGIN), EA_VERSION, _Symbol);
   char post[], result[];
   string resultHeaders;
   int bytes = StringToCharArray(postData, post, 0, WHOLE_ARRAY, CP_UTF8);
   if(bytes > 0) ArrayResize(post, bytes - 1);
   int res = -1;
   int requestError = 0;
   string response = "";
   for(int attempt = 0; attempt < 2; attempt++)
   {
      ArrayResize(result, 0);
      ResetLastError();
      res = WebRequest("POST", url, headers, 6000, post, result, resultHeaders);
      requestError = GetLastError();
      response = CompactJson(CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8));
      if(!RetryLicenseRequest(res, JsonText(response, "reason") == "server_error", requestError == 4014)) break;
      if(attempt == 0) Sleep(250);
   }
   string plan = JsonText(response, "plan");
   bool knownPlan = IsKnownPlan(plan);

   // HTTP 200 alone is NOT a license: the service also returns refusals as 200.
   if(res == 200 && JsonTrue(response, "valid") && knownPlan)
   {
      double pct = JsonNumber(response, "daily_target_pct");
      if((plan == "free" && pct != 0.0) || (plan != "free" && pct < 0.1) || !ValidPlanTarget(plan, pct))
      {
         g_license_verified = false;
         g_license_plan = "Plan target missing/invalid";
         return;
      }
      g_license_verified = true;
      g_last_license_check = now;
      g_license_plan = plan;
      return;
   }

   // Only retryable service outages allow the existing bounded verified-license grace.
   bool retryable = RetryLicenseRequest(res, JsonText(response, "reason") == "server_error", requestError == 4014);
   g_license_pending = retryable;
   if(CanUseCachedLicense((long)now, (long)g_last_license_check, retryable))
   {
      g_license_verified = true;
      Print("Jenvu EA: Licensing service unavailable. Previously verified session uses 24-hour grace.");
      return;
   }
   g_license_verified = false;
   string reason = JsonText(response, "reason");
   if(reason == "") reason = "Invalid response / WebRequest failed";
   g_license_plan = "Refused: " + reason;
   g_last_license_check = 0;
}

void SendBotReport(string event = "", string reason = "")
{
   if(!g_license_verified) return;
   datetime now = TimeGMT();
   if(event == "" && !IsReportDue((long)now, (long)g_last_report_attempt)) return;
   g_last_report_attempt = now;

   double openLots = 0.0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(m_position.SelectByIndex(i) && m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol)
         openLots += m_position.Volume();

   // Count owned entry orders once, not each partial fill.
   MqlDateTime utc; TimeGMT(utc);
   utc.hour = 0; utc.min = 0; utc.sec = 0;
   datetime utcStart = StructToTime(utc);
   datetime serverStart = utcStart + (TimeCurrent() - TimeGMT());
   HistorySelect(serverStart, TimeCurrent());
   ulong seenOrders[];
   int tradesToday = 0;
   for(int i = 0; i < HistoryDealsTotal(); i++)
   {
      ulong deal = HistoryDealGetTicket(i);
      if(deal == 0 || HistoryDealGetInteger(deal, DEAL_MAGIC) != InpMagic ||
         HistoryDealGetString(deal, DEAL_SYMBOL) != _Symbol ||
         HistoryDealGetInteger(deal, DEAL_ENTRY) != DEAL_ENTRY_IN) continue;
      ulong order = (ulong)HistoryDealGetInteger(deal, DEAL_ORDER);
      bool duplicate = false;
      for(int j = 0; j < tradesToday; j++) if(seenOrders[j] == order) duplicate = true;
      if(!duplicate) { ArrayResize(seenOrders, tradesToday + 1); seenOrders[tradesToday++] = order; }
   }
   double balance = AccountInfoDouble(ACCOUNT_BALANCE);
   double equity = AccountInfoDouble(ACCOUNT_EQUITY);
   double dayNet = GetTodayClosedProfit() + GetFloatingProfit();
   string effectiveEvent = event;
   if(effectiveEvent == "" && !g_report_started) effectiveEvent = "start";
   string payload = StringFormat("{\"ip\":\"%s\",\"mt5_account\":\"%I64d\",\"symbol\":\"%s\",\"balance\":%.2f,\"equity\":%.2f,\"today_profit\":%.2f,\"trades_today\":%d,\"open_trades\":%d,\"open_lots\":%.8f,\"target_hit\":%s,\"event\":\"%s\",\"reason\":\"%s\",\"ea_version\":\"%s\"}",
      g_registered_ip, AccountInfoInteger(ACCOUNT_LOGIN), _Symbol, balance, equity, dayNet,
      tradesToday, CountOpenPositions(), openLots, (g_target_hit ? "true" : "false"), effectiveEvent, reason, EA_VERSION);
   char post[], result[];
   string responseHeaders;
   int bytes = StringToCharArray(payload, post, 0, WHOLE_ARRAY, CP_UTF8);
   if(bytes > 0) ArrayResize(post, bytes - 1);
   int status = WebRequest("POST", "https://jenvu.com/api/public/licenses/report", "Content-Type: application/json\r\n", 3000, post, result, responseHeaders);
   string response = CompactJson(CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8));
   if(status == 200 && JsonTrue(response, "valid"))
   {
      g_report_started = effectiveEvent != "stop";
      if(effectiveEvent != "stop")
      {
         if(JsonTrue(response, "stop"))
         {
            if(JsonText(response, "stop_reason") == "target") g_target_hit = true;
            LatchCloseAll("Server daily risk stop");
         }
      }
   }
   else
   {
      PrintFormat("Jenvu live report not accepted (HTTP %d). License checks and local protection remain active.", status);
   }
}

string StopReason(int reason)
{
   switch(reason)
   {
      case REASON_REMOVE: return "remove";
      case REASON_RECOMPILE: return "recompile";
      case REASON_CHARTCHANGE: return "chartchange";
      case REASON_CHARTCLOSE: return "chartclose";
      case REASON_PARAMETERS: return "parameters";
      case REASON_ACCOUNT: return "account";
      case REASON_TEMPLATE: return "template";
      case REASON_INITFAILED: return "initfailed";
      case REASON_CLOSE: return "close";
   }
   return "remove";
}

// TimeGMT is live UTC; broker candle timestamps are converted before pure analysis.
// Tester broker UTC offset must be supplied by the test harness, not guessed from TimeGMT.
int BrokerOffset(){return (int)(MathRound((double)(TimeTradeServer()-TimeGMT())/1800.0)*1800);}
bool GoldSymbol(){string s=_Symbol;StringToUpper(s);return StringFind(s,"XAUUSD")>=0||StringFind(s,"GOLD")>=0;}
bool NewYorkDST(datetime utc){
  MqlDateTime d;TimeToStruct(utc,d);int year=d.year;
  MqlDateTime a;ZeroMemory(a);a.year=year;a.mon=3;a.day=1;a.hour=7;
  datetime march=StructToTime(a);MqlDateTime m;TimeToStruct(march,m);
  datetime start=march+(7-m.day_of_week)%7*86400+7*86400;
  a.mon=11;a.hour=6;datetime nov=StructToTime(a);TimeToStruct(nov,m);
  datetime end=nov+(7-m.day_of_week)%7*86400;
  return utc>=start&&utc<end;
}
bool SessionPaused(datetime utc){MqlDateTime d;TimeToStruct(utc+5*3600,d);return d.hour<6||(d.hour>=12&&d.hour<15);}
bool WeeklyPaused(datetime utc){
  MqlDateTime ny;TimeToStruct(utc-(NewYorkDST(utc)?4:5)*3600,ny);
  return ny.day_of_week==6||(ny.day_of_week==5&&ny.hour>=17)||(ny.day_of_week==0&&ny.hour<19);
}
// Missing calendar is explicitly fail-closed for NEW entries; local stops never wait for it.
bool NewsPausedAt(datetime now){
  string currencies[4]={"USD","XAU","CNY","EUR"};
  for(int k=0;k<4;k++){
    MqlCalendarValue v[];ResetLastError();int n=CalendarValueHistory(v,now-1800,now+1800,NULL,currencies[k]);
    if(n<0){g_status="News calendar unavailable — no new entries";return true;}
    for(int i=0;i<n;i++){MqlCalendarEvent e;if(!CalendarEventById(v[i].event_id,e)){g_status="News event unavailable";return true;}
      if(e.importance==CALENDAR_IMPORTANCE_HIGH)return true;}
  }return false;
}
bool NewsPaused(){return NewsPausedAt(TimeTradeServer());}
bool BrokerOpen(){
  MqlTick tick;if(!SymbolInfoTick(_Symbol,tick)||tick.bid<=0||tick.ask<=0||TimeTradeServer()-tick.time>120)return false;
  if(SymbolInfoInteger(_Symbol,SYMBOL_TRADE_MODE)!=SYMBOL_TRADE_MODE_FULL)return false;
  MqlDateTime d;TimeToStruct(TimeTradeServer(),d);int seconds=d.hour*3600+d.min*60+d.sec;
  for(uint i=0;i<16;i++){datetime from,to;if(!SymbolInfoSessionTrade(_Symbol,(ENUM_DAY_OF_WEEK)d.day_of_week,i,from,to))break;
    int f=(int)(from%86400),t=(int)(to%86400);if(f==t|| (f<t?seconds>=f&&seconds<t:seconds>=f||seconds<t))return true;}
  return false;
}
bool EntryAllowed(datetime utc){
  if(GlobalVariableCheck(Scope("server_stop"))&&GlobalVariableGet(Scope("server_stop"))==(double)(utc/86400)){g_status="Server daily safety stop — no entries";return false;}
  if(!g_license_verified||g_license_pending){g_status="License unavailable — protection only";return false;}
  if(!TerminalInfoInteger(TERMINAL_TRADE_ALLOWED)||!MQLInfoInteger(MQL_TRADE_ALLOWED)||!AccountInfoInteger(ACCOUNT_TRADE_EXPERT)){g_status="Algo Trading permission off";return false;}
  if(WeeklyPaused(utc)){g_status="Weekly open / market pause";return false;}
  if(SessionPaused(utc)){g_status="Session pause — Wait";return false;}
  if(!BrokerOpen()){g_status="Broker market closed";return false;}
  if(NewsPaused()){if(g_status!="News calendar unavailable — no new entries"&&g_status!="News event unavailable")g_status="News pause — Wait";return false;}
  return true;
}
bool LoadM30(M30Bars &w){
  MqlRates bars[];ArraySetAsSeries(bars,false);int n=CopyRates(_Symbol,PERIOD_M30,1,M30_WINDOW,bars);
  w.n=0;if(n<40)return false;int offset=BrokerOffset();
  for(int i=0;i<n;i++){w.b[i].t=(long)bars[i].time-offset;w.b[i].o=bars[i].open;w.b[i].h=bars[i].high;w.b[i].l=bars[i].low;w.b[i].c=bars[i].close;}w.n=n;return true;
}
double VolumeDown(double requested){double step=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_STEP);if(step<=0)return 0;return NormalizeDouble(MathFloor((requested+1e-10)/step)*step,8);}
bool TradeDone(){uint code=m_trade.ResultRetcode();return code==TRADE_RETCODE_DONE||code==TRADE_RETCODE_DONE_PARTIAL;}
double TickPrice(double price,bool up){double tick=SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_SIZE);if(tick<=0)return price;return NormalizeDouble((up?MathCeil(price/tick):MathFloor(price/tick))*tick,(int)SymbolInfoInteger(_Symbol,SYMBOL_DIGITS));}
void StoreInitial(){
  for(int i=PositionsTotal()-1;i>=0;i--)if(m_position.SelectByIndex(i)&&Owned()){
    ulong id=(ulong)m_position.Identifier();if(!GlobalVariableCheck(State(id,"entry"))){
      SaveState(id,"entry",GlobalVariableGet(Scope("entry")));SaveState(id,"initial",GlobalVariableGet(Scope("initial")));
      SaveState(id,"stop",GlobalVariableGet(Scope("initial")));SaveState(id,"volume",m_position.Volume());
      SaveState(id,"time",GlobalVariableGet(Scope("time")));
    }
  }GlobalVariablesFlush();
}
void ProcessClosedM30(){
  M30Bars w;if(!LoadM30(w)){g_status="Waiting for M30 history";return;}
  M30Pivots shown;M30Anchors anchors;M30Signals(w,shown,anchors);
  int last=w.n-1;long closeTime=w.b[last].t+1800;
  // Exit evidence remains active even during licensing, session and news pauses.
  for(int i=PositionsTotal()-1;i>=0;i--)if(m_position.SelectByIndex(i)&&Owned()){
    ulong id=(ulong)m_position.Identifier();bool buy=m_position.PositionType()==POSITION_TYPE_BUY;long entryT=(long)ReadState(id,"time",0);
    bool exit=M30OneCandleExit(w,last,buy,entryT);
    for(int k=0;k<shown.n;k++)if(shown.p[k].high==buy&&shown.p[k].t>=entryT)exit=true;
    if(exit){SaveState(id,"close",1);g_status="Fresh opposite swing — exit";}
  }
  GlobalVariablesFlush();
  if(CountOpenPositions()>0)return;
  // No delayed-entry queue: a paused confirmation is permanently consumed.
  if(!EntryAllowed((datetime)closeTime)||!EntryAllowed(TimeGMT()))return;
  int checked=0;
  for(int k=anchors.n-1;k>=0;k--){
    if(M30Spike(w,anchors.a[k].confirmed))continue;
    datetime time=(datetime)(w.b[anchors.a[k].confirmed].t+1800);
    anchors.a[k].blocked=SessionPaused(time)||WeeklyPaused(time);
    if(checked++<3&&!anchors.a[k].blocked)anchors.a[k].blocked=NewsPausedAt(time+BrokerOffset());
  }
  M30Trade baseline=M30Baseline(w,anchors);
  if(!baseline.exists||baseline.entryI!=last)return;
  int start=MathMax(0,anchors.n-3);
  for(int k=anchors.n-1;k>=start;k--){M30Anchor a=anchors.a[k];
    if(a.i!=baseline.pivot)continue;
    if(a.confirmed!=last||M30Spike(w,last))continue;
    long signal=w.b[a.i].t;if(GlobalVariableCheck(Scope("signal"))&&signal<=GlobalVariableGet(Scope("signal")))return;
    bool buy=!a.high;double entry=w.b[last].c,sl=buy?w.b[last].l:w.b[last].h;
    if(buy?entry<=sl:entry>=sl)return;
    double lots=VolumeDown(M30_LOT),minLot=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MIN),maxLot=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MAX);
    if(lots<minLot||lots>maxLot){g_status="0.05 lot unsupported — entry skipped";return;}
    // Netting must never merge a fresh EA order into a manual/other EA position.
    if(AccountInfoInteger(ACCOUNT_MARGIN_MODE)!=ACCOUNT_MARGIN_MODE_RETAIL_HEDGING&&PositionSelect(_Symbol)){g_status="Existing netting symbol position — entry skipped";return;}
    MqlTick tick;if(!SymbolInfoTick(_Symbol,tick))return;
    double clearance=SymbolInfoInteger(_Symbol,SYMBOL_TRADE_STOPS_LEVEL)*_Point;
    double brokerSL=TickPrice(sl,!buy);
    if(buy?tick.bid-brokerSL<=clearance:brokerSL-tick.ask<=clearance){g_status="Broker cannot accept original wick SL — skipped";return;}
    GlobalVariableSet(Scope("signal"),(double)signal);GlobalVariableSet(Scope("entry"),entry);GlobalVariableSet(Scope("initial"),sl);GlobalVariableSet(Scope("time"),(double)w.b[last].t);GlobalVariablesFlush();
    // Original SL, no fixed TP, no old H1 max-SL/day-breaker strategy additions.
    bool ok=buy?m_trade.Buy(lots,_Symbol,0,brokerSL,0,"Jenvu M30"):m_trade.Sell(lots,_Symbol,0,brokerSL,0,"Jenvu M30");
    if(ok&&TradeDone()){StoreInitial();g_status=buy?"BUY — 70/30 and 1R trail":"SELL — 70/30 and 1R trail";}
    else g_status="Order refused — confirmation not queued";
    return;
  }g_status="Scanning confirmed M30 High/Low";
}
void ManageM30(){
  StoreInitial();
  for(int i=PositionsTotal()-1;i>=0;i--)if(m_position.SelectByIndex(i)&&Owned()){
    ulong ticket=m_position.Ticket(),id=(ulong)m_position.Identifier();bool buy=m_position.PositionType()==POSITION_TYPE_BUY;
    MqlTick tick;if(!SymbolInfoTick(_Symbol,tick))continue;double quote=buy?tick.bid:tick.ask;
    double entry=ReadState(id,"entry",0),initial=ReadState(id,"initial",0),risk=MathAbs(entry-initial);
    if(entry<=0||initial<=0||risk<=0){SaveState(id,"close",1);g_status="Missing M30 state — protection close";}
    double stop=ReadState(id,"stop",initial);
    // Every observed quote is causal. Latch before sending so bounce/restart cannot reopen.
    if(buy?quote<=stop:quote>=stop)SaveState(id,"close",1);
    if(ReadState(id,"close",0)>0){GlobalVariablesFlush();m_trade.PositionClose(ticket);continue;}
    double next=M30TrailingStop(buy,entry,initial,quote,stop);
    if(buy?next>stop:next<stop){stop=next;SaveState(id,"stop",stop);GlobalVariablesFlush();}
    if((buy?quote-entry:entry-quote)>=risk||ReadState(id,"partial",0)>0){
      SaveState(id,"partial",1);GlobalVariablesFlush();
      double original=ReadState(id,"volume",m_position.Volume()),minLot=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MIN);
      double closeLots=VolumeDown(original*0.70);double remaining=NormalizeDouble(original-closeLots,8);
      if(closeLots<minLot||remaining<minLot){g_status="Broker lot step prevents partial; full volume trails";}
      else if(m_position.Volume()>remaining+1e-8){
        closeLots=VolumeDown(m_position.Volume()-remaining);
        if(closeLots>=minLot){
          if(AccountInfoInteger(ACCOUNT_MARGIN_MODE)==ACCOUNT_MARGIN_MODE_RETAIL_HEDGING)m_trade.PositionClosePartial(ticket,closeLots);
          else if(buy)m_trade.Sell(closeLots,_Symbol,0,0,0,"Jenvu M30 partial");else m_trade.Buy(closeLots,_Symbol,0,0,0,"Jenvu M30 partial");
        }
      }
    }
    if(!m_position.SelectByTicket(ticket))continue;
    double current=m_position.StopLoss(),candidate=TickPrice(stop,!buy);
    if(current>0&&(buy?current>candidate:current<candidate))continue;
    double clearance=MathMax(SymbolInfoInteger(_Symbol,SYMBOL_TRADE_STOPS_LEVEL),SymbolInfoInteger(_Symbol,SYMBOL_TRADE_FREEZE_LEVEL))*_Point;
    if((buy?quote-candidate:candidate-quote)>clearance&&MathAbs(current-candidate)>=SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_SIZE))m_trade.PositionModify(ticket,candidate,m_position.TakeProfit());
  }
}
void HUD(){
  string status=CountOpenPositions()>0?"In trade — 70/30 / 1R step-up":g_status;
  string name="JenvuM30Status_"+(string)InpMagic;if(ObjectFind(0,name)<0)ObjectCreate(0,name,OBJ_LABEL,0,0,0);
  ObjectSetInteger(0,name,OBJPROP_CORNER,CORNER_RIGHT_UPPER);ObjectSetInteger(0,name,OBJPROP_ANCHOR,ANCHOR_RIGHT_UPPER);
  ObjectSetInteger(0,name,OBJPROP_XDISTANCE,16);ObjectSetInteger(0,name,OBJPROP_YDISTANCE,24);ObjectSetInteger(0,name,OBJPROP_FONTSIZE,10);
  ObjectSetInteger(0,name,OBJPROP_COLOR,g_license_verified&&!g_license_pending?clrLimeGreen:clrOrangeRed);
  ObjectSetString(0,name,OBJPROP_FONT,"Consolas");ObjectSetString(0,name,OBJPROP_TEXT,status);
  string details="";for(int i=PositionsTotal()-1;i>=0;i--)if(m_position.SelectByIndex(i)&&Owned()){
    ulong id=(ulong)m_position.Identifier();details+=StringFormat("\n%s %.2f | Signal entry %.2f | SL %.2f | P/L $%+.2f",m_position.PositionType()==POSITION_TYPE_BUY?"BUY":"SELL",m_position.Volume(),ReadState(id,"entry",0),ReadState(id,"stop",0),m_position.Profit());}
  Comment("Jenvu Gold M30 v1.00\nIP: ",g_registered_ip,"\nLicense: ",g_license_verified?"VALID":"REFUSED"," / ",g_license_plan,"\n",status,"\nFixed lot 0.05 | Partial 70/30 (broker step)\nPKT pause 00–06 / 12–15 | News ±30m",details);
}
int OnInit(){
  if(!GoldSymbol()||_Period!=PERIOD_M30){Alert("Jenvu M30: attach only to XAUUSD/Gold M30");return INIT_FAILED;}
  // Calendar/time emulation in Strategy Tester is not certified by these native tests.
  if(MQLInfoInteger(MQL_TESTER)){Alert("M30 tester needs verified historical calendar and UTC offset; demo-test this release");return INIT_FAILED;}
  m_trade.SetExpertMagicNumber(InpMagic);m_trade.SetDeviationInPoints(30);m_trade.SetTypeFillingBySymbol(_Symbol);
  CheckLicenseAndUpdatePlan(true);
  if(!g_license_verified&&!g_license_pending&&CountOpenPositions()==0)return INIT_FAILED;
  g_last_bar=iTime(_Symbol,PERIOD_M30,0);g_initialized=true;
  if(!EventSetTimer(3))return INIT_FAILED;SendBotReport("start");HUD();return INIT_SUCCEEDED;
}
void OnTick(){if(!g_initialized)return;g_target_hit=GlobalVariableCheck(Scope("server_stop"))&&GlobalVariableGet(Scope("server_stop"))==(double)(TimeGMT()/86400);ManageM30();datetime bar=iTime(_Symbol,PERIOD_M30,0);
  if(bar!=0&&bar!=g_last_bar){g_last_bar=bar;ProcessClosedM30();ManageM30();}HUD();}
void OnTimer(){if(!g_initialized)return;g_target_hit=GlobalVariableCheck(Scope("server_stop"))&&GlobalVariableGet(Scope("server_stop"))==(double)(TimeGMT()/86400);ManageM30();CheckLicenseAndUpdatePlan();SendBotReport();
  if(CountOpenPositions()==0)EntryAllowed(TimeGMT());HUD();}
void OnDeinit(const int reason){if(g_initialized)SendBotReport("stop",StopReason(reason));EventKillTimer();ObjectDelete(0,"JenvuM30Status_"+(string)InpMagic);Comment("");}
