#property strict
#property copyright "Jenvu Inc."
#property link "https://jenvu.com"
#property version "4.09"
#property description "Jenvu Inc. — JX V4.09 Gold M30 Terminal Engine"
#include <Trade/Trade.mqh>

input string LicenseKey = "";  // Private license from Jenvu Bot page
input string MyIP = "";        // Registered PC/VPS public IP
// Sizing is controlled only by verified Jenvu admin settings. No user lot input.
double balanceUnit=2500,lotPerUnit=0.05,riskPerUnit=50;
int entryChecks=2,exitChecks=2;
string entryCommand="",exitCommand="";
long entryObserved=0,exitObserved=0;
int entryCount=0,exitCount=0;

const ulong MAGIC = 310026;
const string BASE = "https://jenvu.com/api/public/terminal/";

CTrade tx;
string status="Checking license",scope="";
string connectionKey="",connectionIP="",lastWarning="";
string dailyScope="";
double dailyStart=0;
bool dailyReady=false,dailyLocked=false;
const double DAILY_LOSS_RATE=120.0/2500.0;
bool configurationReady=false,connected=false;
datetime lastPoll=0,lastReport=0;

// Hard configuration problem: one popup + beep, then the HUD keeps the detail.
void Warn(string shortText,string detail){
 status=shortText;
 if(lastWarning!=detail){lastWarning=detail;Print("JX V4.09: ",detail);PlaySound("alert.wav");Alert("Jenvu Inc. | JX V4.09\n",detail);}
}
// Temporary network blip: journal only. No popup, no beep, the bot keeps retrying.
void Note(string detail){Print("JX V4.09: ",detail);}

bool GoldSymbol(string symbol){StringToUpper(symbol);int prefix=StringFind(symbol,"XAUUSD")==0?6:StringFind(symbol,"GOLD")==0?4:0;if(prefix==0)return false;for(int i=prefix;i<StringLen(symbol);i++){ushort c=StringGetCharacter(symbol,i);if(!((c>=65&&c<=90)||(c>=48&&c<=57)||c==46||c==95||c==45))return false;}return true;}

bool authorized=false;

string Escape(string s){StringReplace(s,"\\","\\\\");StringReplace(s,"\"","\\\"");return s;}
string Value(string json,string key){
 int p=StringFind(json,"\""+key+"\"");if(p<0)return "";
 p=StringFind(json,":",p);if(p<0)return "";p++;
 while(p<StringLen(json)&&StringGetCharacter(json,p)==32)p++;
 if(StringGetCharacter(json,p)==34){int e=StringFind(json,"\"",p+1);if(e<0)return "";return StringSubstr(json,p+1,e-p-1);}
 int e=p;while(e<StringLen(json)){ushort c=StringGetCharacter(json,e);if(c==44||c==125||c==10)break;e++;}return StringSubstr(json,p,e-p);
}
bool Post(string path,string payload,string &response){
 char body[],result[];string headers;
 StringToCharArray(payload,body,0,WHOLE_ARRAY,CP_UTF8);if(ArraySize(body)>0)ArrayResize(body,ArraySize(body)-1);
 ResetLastError();int code=WebRequest("POST",BASE+path,"Content-Type: application/json\r\n",5000,body,result,headers);
 int error=GetLastError();
 response=CharArrayToString(result,0,WHOLE_ARRAY,CP_UTF8);
 bool valid=code==200 && Value(response,"valid")=="true";
 if(valid){connected=true;return true;}
 connected=false;
 if(code==-1&&error==4014)Warn("WebRequest blocked — allow https://jenvu.com","Allow WebRequest for https://jenvu.com in MT5: Tools -> Options -> Expert Advisors -> Allow WebRequest for listed URL. Click OK, then reattach JX V4.09.");
 else if(code==403)Warn("License or IP not accepted","License or IP not accepted. Copy your private license from the Jenvu Bot page, enter your registered public IP, and check your active Ultra plan and linked MT5 account.");
 else if(code==400)Warn("Check license and IP","Invalid connection details. Check the private license and registered public IP, then reattach JX V4.09.");
 else Note("Connection unavailable (HTTP "+IntegerToString(code)+", error "+IntegerToString(error)+"). Retrying automatically; open trades keep their SL, TP and local trailing.");
 return false;
}
string Auth(){return "\"license_key\":\""+Escape(connectionKey)+"\",\"ip\":\""+Escape(connectionIP)+"\",\"mt5_account\":\""+(string)AccountInfoInteger(ACCOUNT_LOGIN)+"\",\"symbol\":\""+Escape(_Symbol)+"\",\"timeframe\":30,\"protocol\":2";}
string Key(string s){return scope+s;}
double Stored(string s){return GlobalVariableCheck(Key(s))?GlobalVariableGet(Key(s)):0;}
void Save(string s,double n){GlobalVariableSet(Key(s),n);GlobalVariablesFlush();}
bool Owned(ulong ticket){return PositionSelectByTicket(ticket)&&PositionGetString(POSITION_SYMBOL)==_Symbol&&(ulong)PositionGetInteger(POSITION_MAGIC)==MAGIC;}
ulong Position(){for(int i=PositionsTotal()-1;i>=0;i--){ulong t=PositionGetTicket(i);if(Owned(t))return t;}return 0;}
bool Filled(){uint r=tx.ResultRetcode();return r==TRADE_RETCODE_DONE||r==TRADE_RETCODE_DONE_PARTIAL;}
double Volume(double wanted){
 double step=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_STEP),min=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MIN),max=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MAX);
 if(step<=0||min<=0||max<min||wanted<=0)return 0;
 double lot=NormalizeDouble(MathFloor((MathMin(wanted,max)+1e-10)/step)*step,8);
 return lot+1e-10>=min?lot:0;
}
double Lot(){return balanceUnit>0?Volume(AccountInfoDouble(ACCOUNT_BALANCE)*lotPerUnit/balanceUnit):0;}
// Account-wide equity budget; persistent UTC lock is independent of chart/symbol.
double DailyStored(string key){return GlobalVariableCheck(dailyScope+key)?GlobalVariableGet(dailyScope+key):0;}
void DailySave(string key,double value){GlobalVariableSet(dailyScope+key,value);GlobalVariablesFlush();}
double DailyLimit(double capital){return NormalizeDouble(capital*DAILY_LOSS_RATE,2);}
bool RefreshDaily(){
 datetime utc=TimeGMT(),day=utc-utc%86400;
 if(DailyStored("day")!=(double)day){
  // MT5 history timestamps use broker time; reconstruct all balance movements.
  datetime brokerNow=TimeCurrent(),brokerStart=day+(brokerNow-utc);
  if(!HistorySelect(brokerStart,brokerNow)){dailyReady=false;return false;}
  double movements=0;
  for(int i=0;i<HistoryDealsTotal();i++){ulong deal=HistoryDealGetTicket(i);if(deal==0){dailyReady=false;return false;}
   movements+=HistoryDealGetDouble(deal,DEAL_PROFIT)+HistoryDealGetDouble(deal,DEAL_COMMISSION)+HistoryDealGetDouble(deal,DEAL_SWAP)+HistoryDealGetDouble(deal,DEAL_FEE);
  }
  double opening=AccountInfoDouble(ACCOUNT_BALANCE)-movements;
  if(!MathIsValidNumber(opening)||opening<=0){dailyReady=false;return false;}
  // Commit marker last so an interrupted reset cannot reuse yesterday's capital.
  DailySave("day",0);DailySave("start",opening);DailySave("locked",0);DailySave("day",(double)day);
 }
 dailyStart=DailyStored("start");dailyReady=MathIsValidNumber(dailyStart)&&dailyStart>0;
 double equity=AccountInfoDouble(ACCOUNT_EQUITY);
 if(!MathIsValidNumber(equity)){dailyReady=false;return false;}
 dailyLocked=DailyStored("locked")>0;
 if(dailyReady&&equity<=dailyStart-DailyLimit(dailyStart)){DailySave("locked",1);dailyLocked=true;}
 return dailyReady;
}
double RemainingDailyRisk(){
 if(!RefreshDaily()||dailyLocked)return 0;
 return MathMax(0,AccountInfoDouble(ACCOUNT_EQUITY)-(dailyStart-DailyLimit(dailyStart)));
}
void DailyProtect(){
 if(!RefreshDaily()){status="Daily accounting unavailable — new entries paused";return;}
 if(dailyLocked){CloseOwned();status="Daily loss limit — paused until next UTC day";}
}
double RiskLot(double entry,double stop,bool buy){
 double loss=0;if(balanceUnit<=0||riskPerUnit<=0||!OrderCalcProfit(buy?ORDER_TYPE_BUY:ORDER_TYPE_SELL,_Symbol,1.0,entry,stop,loss)||loss>=0)return 0;
 double cap=MathMin(AccountInfoDouble(ACCOUNT_BALANCE)/balanceUnit*riskPerUnit,RemainingDailyRisk());
 return Volume(MathMin(AccountInfoDouble(ACCOUNT_BALANCE)/balanceUnit*lotPerUnit,cap/MathAbs(loss)));
}
bool ConfirmCommand(string command,long observed,int required,string &previous,long &last,int &count){
 if(command==""||observed<=0){previous="";last=0;count=0;return false;}
 if(command==previous&&observed<=last)return false;
 count=command==previous&&observed-last<=5000?count+1:1;previous=command;last=observed;
 return count>=required;
}
void ResetChecks(){entryCommand="";exitCommand="";entryObserved=0;exitObserved=0;entryCount=0;exitCount=0;}
double Partial(double volume){
 double min=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MIN),step=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_STEP);
 if(step<=0)return 0;double part=NormalizeDouble(MathFloor((volume*0.7+1e-10)/step)*step,8);
 return part+1e-10>=min&&volume-part+1e-10>=min?part:0;
}
double RoundStop(double price,bool buy){double tick=SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_SIZE);if(tick<=0)return 0;return NormalizeDouble((buy?MathFloor(price/tick):MathCeil(price/tick))*tick,(int)SymbolInfoInteger(_Symbol,SYMBOL_DIGITS));}
bool ValidStop(double price,bool buy){
 MqlTick q;if(!SymbolInfoTick(_Symbol,q)||price<=0)return false;
 double gap=MathMax(SymbolInfoInteger(_Symbol,SYMBOL_TRADE_STOPS_LEVEL),SymbolInfoInteger(_Symbol,SYMBOL_TRADE_FREEZE_LEVEL))*_Point;
 return buy?price<q.bid-gap:price>q.ask+gap;
}
void CloseOwned(){
 for(int i=PositionsTotal()-1;i>=0;i--){ulong ticket=PositionGetTicket(i);if(!Owned(ticket))continue;
  Save("exit",1);if(!tx.PositionClose(ticket)||!Filled())status="Exit pending — retrying";
 }
 if(Position()==0){Save("exit",0);status="Waiting for the next Gold M30 signal";}
}
// Runs on every tick and every second with or without a server connection.
void Protect(){
 ulong ticket=Position();if(ticket==0)return;
 if(Stored("exit")>0){CloseOwned();return;}
 if(!Owned(ticket))return;
 bool buy=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY;
 double sl=PositionGetDouble(POSITION_SL),tp=PositionGetDouble(POSITION_TP),volume=PositionGetDouble(POSITION_VOLUME);
 double entry=Stored("entry"),r=Stored("risk");if(entry<=0||r<=0){status="Open trade held — broker SL retained";return;}
 MqlTick q;if(!SymbolInfoTick(_Symbol,q))return;double px=buy?q.bid:q.ask;
 // Only observed post-entry executable broker quotes arm the local ladder.
 double attained=(buy?px-entry:entry-px)/r;
 double highest=MathMax(Stored("rr"),MathFloor(attained+1e-8));
 if(highest>Stored("rr"))Save("rr",highest);
 double best=Stored("bestSL");
 if(highest>=1){double candidate=entry+(buy?1:-1)*(highest-1)*r;best=best<=0?candidate:(buy?MathMax(best,candidate):MathMin(best,candidate));}

 if(best>0){Save("bestSL",best);if((buy&&px<=best)||(!buy&&px>=best)){Save("exit",1);CloseOwned();return;}}
 // Persist partial intent before submission, reconcile actual volume after crash/restart.
 if(highest>=1&&Stored("partialDone")==0){
  double original=Stored("volume"),part=Partial(original);
  if(part<=0){Save("partialDone",1);status="Lot step prevents partial — full runner protected";}
  else if(volume<=original-part+1e-8)Save("partialDone",1);
  else {
   double remaining=NormalizeDouble(volume-(original-part),8);Save("partialIntent",1);
   bool ok=false;
   if(AccountInfoInteger(ACCOUNT_MARGIN_MODE)==ACCOUNT_MARGIN_MODE_RETAIL_HEDGING)ok=tx.PositionClosePartial(ticket,remaining);
   else ok=buy?tx.Sell(remaining,_Symbol):tx.Buy(remaining,_Symbol);
   if(ok&&Filled()&&Owned(ticket)&&PositionGetDouble(POSITION_VOLUME)<=original-part+1e-8){Save("partialDone",1);Save("partialIntent",0);}
  }
 }
 if(!Owned(ticket))return;
 double target=RoundStop(best,buy);
 if(target>0&&(sl==0||(buy?target>sl+_Point/2:target<sl-_Point/2))&&ValidStop(target,buy)){
  if(!tx.PositionModify(ticket,target,tp)||!Filled())status="SL update pending — local protection active";
 }
}
void Poll(){
 DailyProtect();
 string result;bool ok=Post("state","{"+Auth()+"}",result);
 if(!ok){authorized=false;ResetChecks();status="No new trades until connection returns";return;}
 lastWarning="";
 long server=StringToInteger(Value(result,"server_time")),observed=StringToInteger(Value(result,"observed_at"));
 if(Value(result,"protocol")!="2"||MathAbs((double)(TimeGMT()-server))>5||observed<=0||MathAbs((double)(server*1000-observed))>5000){authorized=false;ResetChecks();status="Fresh state required — retrying";return;}
 double unit=StringToDouble(Value(result,"balance_unit")),lots=StringToDouble(Value(result,"lot_per_unit")),cap=StringToDouble(Value(result,"risk_per_unit"));
 int ec=(int)StringToInteger(Value(result,"entry_checks")),xc=(int)StringToInteger(Value(result,"exit_checks"));
 if(unit<100||lots<=0||cap<1||ec<2||ec>5||xc<2||xc>5){authorized=false;ResetChecks();status="Valid online settings required";return;}
 authorized=true;balanceUnit=unit;lotPerUnit=lots;riskPerUnit=cap;entryChecks=ec;exitChecks=xc;
 string id=Value(result,"signal_id"),state=Value(result,"state"),direction=Value(result,"side");double idNum=(double)StringToInteger(id);
 ulong ticket=Position();
 if(Value(result,"daily_locked")=="true"){DailySave("locked",1);dailyLocked=true;DailyProtect();ResetChecks();return;}
 if(Value(result,"close_positions")=="true"){ResetChecks();if(ticket>0){Save("exit",1);CloseOwned();}status="Admin emergency close — new entries paused";return;}
 if(ticket>0){
  string command="";double active=Stored("active");
  if(Value(result,"exit_now")=="true"&&(double)StringToInteger(Value(result,"exit_signal_id"))==active)command=DoubleToString(active,0)+":structural";
  // A newer confirmed opposite entry also means Terminal Exit Now. Same-side replacement does not.
  if(idNum>active&&state=="open"&&direction!=(PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY?"BUY":"SELL")&&(direction=="BUY"||direction=="SELL"))command=DoubleToString(active,0)+":opposite:"+id;
  if(ConfirmCommand(command,observed,exitChecks,exitCommand,exitObserved,exitCount)){Save("exit",1);CloseOwned();}
  else {status=command==""?"Trade running — broker SL and local RR trailing":"Confirming Terminal Exit Now";Protect();}
  return;
 }
 if(!RefreshDaily()||dailyLocked){ResetChecks();status="Daily loss protection — new entries paused";return;}
 if(Value(result,"admin_halt")=="true"){ResetChecks();status="Admin Paused — existing protection retained";return;}
 if(state!="open"||Value(result,"entry_allowed")!="true"||idNum<=0||idNum<=Stored("consumed")){ResetChecks();status=Value(result,"session_paused")=="true"?"Session paused — next eligible signal awaited":"Waiting for the next Gold M30 signal";return;}
 if(direction!="BUY"&&direction!="SELL"){ResetChecks();return;}
 if(!ConfirmCommand(id+":"+direction,observed,entryChecks,entryCommand,entryObserved,entryCount)){status="Confirming fresh Terminal entry";return;}
 if(AccountInfoInteger(ACCOUNT_MARGIN_MODE)!=ACCOUNT_MARGIN_MODE_RETAIL_HEDGING&&PositionSelect(_Symbol)){status="Other position exists — entry skipped";Save("consumed",idNum);return;}
 bool buy=direction=="BUY";double r=StringToDouble(Value(result,"risk"));MqlTick q;
 if(!SymbolInfoTick(_Symbol,q)||r<=0||TimeCurrent()-q.time>5){status="Fresh broker quote required";return;}
 double entry=buy?q.ask:q.bid,stop=RoundStop(entry+(buy?-r:r),buy),lot=RiskLot(entry,stop,buy);
 if(lot<=0||!ValidStop(stop,buy)){status="Broker minimum lot or stop prevents safe entry";return;}
 if(!TerminalInfoInteger(TERMINAL_TRADE_ALLOWED)||!MQLInfoInteger(MQL_TRADE_ALLOWED)){status="Enable Algo Trading";return;}
 string claim;
 if(!Post("claim","{"+Auth()+",\"signal_id\":\""+id+"\"}",claim)){ResetChecks();status="Entry claim unavailable — retrying verification";return;}
 if(Value(claim,"claimed")!="true"){Save("consumed",idNum);status="Signal already claimed or no longer eligible";return;}
 // Check account equity again after the claim call, before submitting any order.
 DailyProtect();if(!dailyReady||dailyLocked){Save("consumed",idNum);return;}
 // Re-read the executable quote AFTER the claim network call; no stale pre-request stop/lot.
 if(!SymbolInfoTick(_Symbol,q)||TimeCurrent()-q.time>5){Save("consumed",idNum);status="Claimed signal requires a fresh broker quote — entry not sent";return;}
 entry=buy?q.ask:q.bid;stop=RoundStop(entry+(buy?-r:r),buy);lot=RiskLot(entry,stop,buy);
 if(lot<=0||!ValidStop(stop,buy)){Save("consumed",idNum);status="Claimed signal has invalid broker stop/volume — entry not sent";return;}
 // Consume before submission: broker timeout outcomes must never create duplicate exposure.
 Save("consumed",idNum);Save("active",idNum);Save("entry",entry);Save("risk",MathAbs(entry-stop));Save("volume",lot);Save("rr",0);Save("partialDone",0);Save("partialIntent",0);Save("exit",0);Save("bestSL",stop);
 bool sent=buy?tx.Buy(lot,_Symbol,0,stop,0,"JV:"+id):tx.Sell(lot,_Symbol,0,stop,0,"JV:"+id);
 if(!sent||!Filled()){status="Order not confirmed — check broker journal; duplicate retry blocked";return;}
 ticket=Position();if(ticket>0&&Owned(ticket)){double fill=PositionGetDouble(POSITION_PRICE_OPEN);Save("entry",fill);Save("risk",MathAbs(fill-stop));Save("volume",PositionGetDouble(POSITION_VOLUME));}
 status=direction+" active — broker protection running";ResetChecks();Protect();
}
string Iso(datetime t){MqlDateTime d;TimeToStruct(t,d);return StringFormat("%04d-%02d-%02dT%02d:%02d:%02dZ",d.year,d.mon,d.day,d.hour,d.min,d.sec);}
string Number(double n){return DoubleToString(n,8);}
void Report(string event="tick",string reason=""){
 RefreshDaily();
 string trades="",sep="";int count=0,opened=0,closedToday=0;double lots=0,profit=0;double ack=Stored("reportAck"),nextAck=ack;
 datetime now=TimeCurrent(),midnight=now-now%86400;
 for(int i=PositionsTotal()-1;i>=0&&count<50;i--){ulong ticket=PositionGetTicket(i);if(!Owned(ticket))continue;
  bool buy=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY;double v=PositionGetDouble(POSITION_VOLUME);opened++;lots+=v;
  trades+=sep+"{\"ticket\":\""+(string)ticket+"\",\"signal_id\":\""+DoubleToString(Stored("active"),0)+"\",\"side\":\""+(buy?"BUY":"SELL")+"\",\"status\":\"open\",\"volume\":"+Number(v)+",\"entry\":"+Number(PositionGetDouble(POSITION_PRICE_OPEN))+",\"exit\":null,\"profit\":"+Number(PositionGetDouble(POSITION_PROFIT))+",\"commission\":0,\"swap\":"+Number(PositionGetDouble(POSITION_SWAP))+",\"occurred_at\":\""+Iso(TimeGMT())+"\"}";sep=",";count++;
 }
 if(HistorySelect(0,now)){
  for(int i=0;i<HistoryDealsTotal();i++){ulong deal=HistoryDealGetTicket(i);if(deal==0||HistoryDealGetString(deal,DEAL_SYMBOL)!=_Symbol||(ulong)HistoryDealGetInteger(deal,DEAL_MAGIC)!=MAGIC)continue;
   long type=HistoryDealGetInteger(deal,DEAL_ENTRY);datetime at=(datetime)HistoryDealGetInteger(deal,DEAL_TIME);
   double net=HistoryDealGetDouble(deal,DEAL_PROFIT)+HistoryDealGetDouble(deal,DEAL_COMMISSION)+HistoryDealGetDouble(deal,DEAL_SWAP);if(at>=midnight)profit+=net;
   if(type!=DEAL_ENTRY_OUT&&type!=DEAL_ENTRY_OUT_BY)continue;if(at>=midnight)closedToday++;if(count>=50||(double)deal<=ack)continue;
   ulong pos=(ulong)HistoryDealGetInteger(deal,DEAL_POSITION_ID);double entry=0,openingCommission=0,openingVolume=0;string sig="";
   // Find the opening deal for this exact position (not the latest account signal).
   for(int j=0;j<HistoryDealsTotal();j++){ulong first=HistoryDealGetTicket(j);if((ulong)HistoryDealGetInteger(first,DEAL_POSITION_ID)==pos&&HistoryDealGetInteger(first,DEAL_ENTRY)==DEAL_ENTRY_IN){entry=HistoryDealGetDouble(first,DEAL_PRICE);openingCommission=HistoryDealGetDouble(first,DEAL_COMMISSION);openingVolume=HistoryDealGetDouble(first,DEAL_VOLUME);string c=HistoryDealGetString(first,DEAL_COMMENT);if(StringFind(c,"JV:")==0)sig=StringSubstr(c,3);break;}}
   if(entry<=0||sig=="")continue;
   bool originalBuy=HistoryDealGetInteger(deal,DEAL_TYPE)==DEAL_TYPE_SELL;
   datetime utc=at+(TimeGMT()-TimeCurrent());
   trades+=sep+"{\"ticket\":\""+(string)deal+"\",\"signal_id\":\""+sig+"\",\"side\":\""+(originalBuy?"BUY":"SELL")+"\",\"status\":\"closed\",\"volume\":"+Number(HistoryDealGetDouble(deal,DEAL_VOLUME))+",\"entry\":"+Number(entry)+",\"exit\":"+Number(HistoryDealGetDouble(deal,DEAL_PRICE))+",\"profit\":"+Number(HistoryDealGetDouble(deal,DEAL_PROFIT))+",\"commission\":"+Number(HistoryDealGetDouble(deal,DEAL_COMMISSION)+(openingVolume>0?openingCommission*HistoryDealGetDouble(deal,DEAL_VOLUME)/openingVolume:0))+",\"swap\":"+Number(HistoryDealGetDouble(deal,DEAL_SWAP))+",\"occurred_at\":\""+Iso(utc)+"\"}";sep=",";count++;nextAck=MathMax(nextAck,(double)deal);
  }
 }
 string daily=dailyReady?",\"daily_start_balance\":"+Number(dailyStart)+",\"daily_locked\":"+(dailyLocked?"true":"false"):"";
 string payload="{"+Auth()+daily+",\"balance\":"+Number(AccountInfoDouble(ACCOUNT_BALANCE))+",\"equity\":"+Number(AccountInfoDouble(ACCOUNT_EQUITY))+",\"today_profit\":"+Number(profit)+",\"open_trades\":"+(string)opened+",\"open_lots\":"+Number(lots)+",\"trades_today\":"+(string)closedToday+",\"event\":\""+event+"\",\"reason\":\""+reason+"\",\"trades\":["+trades+"]}";
 string response;if(Post("report",payload,response)){if(event!="stop")Save("reportAck",nextAck);}else Print("Jenvu: usage report not confirmed; will retry. No credentials logged.");
}
// Compact, left-aligned HUD. The connection word always sits on its own first line.
void Hud(){
 bool hasTrade=Position()>0;
 string out="Jenvu Inc. | JX V4.09 · Gold M30\n";
 out+=connected?"Status:  Connected\n":"Status:  Offline — reconnecting automatically\n";
 out+="Mode:    "+status+"\n";
 out+="Lot:     "+DoubleToString(Lot(),2)+" · "+"Admin-managed auto sizing"+"\n";
 out+=hasTrade?"Trade:   Open — broker SL and local RR trailing\n":"Trade:   No open trade\n";
 out+="Safety:  Broker SL retained; trailing requires MT5 and broker online";
 Comment(out);
}
int OnInit(){
 connectionKey=LicenseKey;StringTrimLeft(connectionKey);StringTrimRight(connectionKey);
 connectionIP=MyIP;StringTrimLeft(connectionIP);StringTrimRight(connectionIP);
 if(!GoldSymbol(_Symbol)){Warn("Gold symbol required","Invalid symbol. JX V4.09 works only on Gold: XAUUSD or GOLD, including broker suffixes. Open a Gold M30 chart and reattach the bot.");return INIT_SUCCEEDED;}
 if(_Period!=PERIOD_M30){Warn("M30 timeframe required","Invalid timeframe. JX V4.09 requires M30 (30 minutes). Select M30 and reattach the bot.");return INIT_SUCCEEDED;}
 if(AccountInfoString(ACCOUNT_CURRENCY)!="USD"){Warn("USD account required","Invalid account currency. JX V4.09 currently requires a USD-denominated MT5 account.");return INIT_SUCCEEDED;}
 if(StringLen(connectionKey)!=24||connectionIP==""){Warn("Check license and IP","Invalid license or IP. Copy the private license from the Jenvu Bot page and enter your registered public IP. Lot sizing is automatic and admin-managed.");return INIT_SUCCEEDED;}
 string broker=AccountInfoString(ACCOUNT_SERVER);uint hash=2166136261;
 for(int j=0;j<StringLen(broker);j++)hash=(hash^StringGetCharacter(broker,j))*16777619;
 scope="JV."+(string)AccountInfoInteger(ACCOUNT_LOGIN)+"."+(string)hash+"."+_Symbol+".";
 tx.SetExpertMagicNumber(MAGIC);tx.SetDeviationInPoints(30);tx.SetTypeFillingBySymbol(_Symbol);tx.SetAsyncMode(false);
 dailyScope="JV.D."+(string)AccountInfoInteger(ACCOUNT_LOGIN)+"."+(string)hash+".";
 configurationReady=true;
 // Upgrade an existing owned position without importing a web-feed stop or RR hint.
 ulong existing=Position();if(existing>0&&Owned(existing)&&Stored("protocol")<2){
  Save("entry",PositionGetDouble(POSITION_PRICE_OPEN));Save("bestSL",PositionGetDouble(POSITION_SL));Save("rr",0);Save("protocol",2);
 }
 DailyProtect();Report("start");Poll();
 EventSetTimer(1);lastReport=TimeLocal();Hud();return INIT_SUCCEEDED;
}
void OnTick(){if(!configurationReady)return;DailyProtect();Protect();Hud();}
void OnTimer(){if(!configurationReady)return;DailyProtect();Protect();if(TimeLocal()-lastPoll>=1){lastPoll=TimeLocal();Poll();Protect();}if(TimeLocal()-lastReport>=60){lastReport=TimeLocal();Report();}Hud();}
void OnDeinit(const int reason){EventKillTimer();if(configurationReady&&reason!=REASON_INITFAILED){string r=reason==REASON_REMOVE?"remove":reason==REASON_CHARTCLOSE?"chartclose":reason==REASON_ACCOUNT?"account":"parameters";Report("stop",r);}Comment("");}
