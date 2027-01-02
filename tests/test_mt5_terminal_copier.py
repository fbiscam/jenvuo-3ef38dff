"""Run the actual receiver MQL volume/stop functions in native broker mocks.
This is not MetaEditor compilation or a real MT5 execution/backtest.
"""
import re
import pathlib
import subprocess
import tempfile
import unittest

SOURCE = pathlib.Path(__file__).resolve().parents[1] / 'resources/mt5/JX V4.09.mq5'

def function(name):
    text = SOURCE.read_text()
    start = re.search(r'(?:double|bool|string|void|int|ulong) '+name+r'\(',text).start()
    brace = text.index('{', start)
    depth = 1
    end = brace + 1
    while depth:
        depth += (text[end] == '{') - (text[end] == '}')
        end += 1
    return text[start:end]

class CopierBrokerRules(unittest.TestCase):
    def test_actual_persistent_daily_equity_guard(self):
        stubs = r"""
#include <cassert>
#include <cmath>
#include <algorithm>
#include <string>
#include <map>
using string=std::string;using datetime=long;using ulong=unsigned long;
const int ACCOUNT_BALANCE=1,ACCOUNT_EQUITY=2,DEAL_PROFIT=3,DEAL_COMMISSION=4,DEAL_SWAP=5,DEAL_FEE=6;
const double DAILY_LOSS_RATE=120.0/2500.0;
string dailyScope="account1.",status;double dailyStart=0,balance=2500,equity=2500,movement=0;
bool dailyReady=false,dailyLocked=false,history=true,closeFails=false;long now=1798891200;int owned=1,manual=1,closes=0;
std::map<string,double> store;
bool GlobalVariableCheck(string k){return store.count(k)>0;}double GlobalVariableGet(string k){return store[k];}
void GlobalVariableSet(string k,double v){store[k]=v;}void GlobalVariablesFlush(){}
datetime TimeGMT(){return now;}datetime TimeCurrent(){return now+7200;}
bool HistorySelect(datetime,datetime){return history;}int HistoryDealsTotal(){return 1;}ulong HistoryDealGetTicket(int){return 1;}
double HistoryDealGetDouble(ulong,int field){return field==DEAL_PROFIT?movement:0;}
double AccountInfoDouble(int field){return field==ACCOUNT_BALANCE?balance:equity;}
bool MathIsValidNumber(double v){return std::isfinite(v);}double MathMax(double a,double b){return std::max(a,b);}
double NormalizeDouble(double x,int d){double p=std::pow(10,d);return std::round(x*p)/p;}
void CloseOwned(){if(owned){closes++;if(!closeFails)owned=0;}}
"""
        main = r"""
int main(){
 assert(RefreshDaily()&&dailyStart==2500);assert(DailyLimit(dailyStart)==120);
 equity=2400;assert(RemainingDailyRisk()==20);equity=2380;closeFails=true;DailyProtect();assert(dailyLocked&&closes==1&&owned==1&&manual==1);
 equity=2600;dailyLocked=false;dailyStart=0;DailyProtect();assert(dailyLocked&&closes==2); // restart/recovery stays stopped
 closeFails=false;DailyProtect();assert(owned==0&&manual==1&&RemainingDailyRisk()==0);
 now+=86400;balance=5000;equity=5000;movement=0;assert(RefreshDaily()&&!dailyLocked&&dailyStart==5000&&DailyLimit(dailyStart)==240);
 dailyScope="account2.";balance=10000;equity=10000;assert(RefreshDaily()&&!dailyLocked&&DailyLimit(dailyStart)==480);
 // Reattach mid-day reconstructs all account cash changes, then freezes opening capital.
 dailyScope="account3.";balance=2700;equity=2700;movement=200;assert(RefreshDaily()&&dailyStart==2500);
 balance=2900;movement=400;assert(RefreshDaily()&&dailyStart==2500);
 dailyScope="account4.";history=false;assert(!RefreshDaily()&&RemainingDailyRisk()==0);
 history=true;balance=100000;movement=0;equity=100000;assert(RefreshDaily()&&DailyLimit(dailyStart)==4800);
}
"""
        with tempfile.TemporaryDirectory() as path:
            path=pathlib.Path(path);source=path/'daily.cpp';binary=path/'daily'
            source.write_text(stubs+'\n'.join(function(n) for n in ['DailyStored','DailySave','DailyLimit','RefreshDaily','RemainingDailyRisk','DailyProtect'])+main)
            subprocess.run(['g++','-std=c++17',str(source),'-o',str(binary)],check=True,capture_output=True,text=True)
            subprocess.run([str(binary)],check=True)

    def test_daily_close_retries_only_actual_owned_positions(self):
        stubs = r"""
#include <cassert>
#include <string>
#include <vector>
using string=std::string;using ulong=unsigned long;
string _Symbol="XAUUSD",status;const ulong MAGIC=310026;
const int POSITION_SYMBOL=1,POSITION_MAGIC=2;
struct P{ulong ticket,magic;string symbol;bool open;};
std::vector<P> positions={{1,MAGIC,_Symbol,true},{2,123,_Symbol,true},{3,MAGIC,"EURUSD",true}};P* selected=nullptr;
bool fail=true;int attempts=0;double exitIntent=0;
int PositionsTotal(){return positions.size();}
ulong PositionGetTicket(int i){selected=&positions[i];return selected->ticket;}
bool PositionSelectByTicket(ulong ticket){for(auto &p:positions)if(p.ticket==ticket&&p.open){selected=&p;return true;}return false;}
string PositionGetString(int){return selected->symbol;}long PositionGetInteger(int){return selected->magic;}
void Save(string,double v){exitIntent=v;}
bool Filled(){return !fail;}
struct Trader{bool PositionClose(ulong ticket){attempts++;if(fail)return false;for(auto &p:positions)if(p.ticket==ticket)p.open=false;return true;}}tx;
"""
        main = r"""
int main(){CloseOwned();assert(attempts==1&&exitIntent==1&&positions[0].open&&positions[1].open&&positions[2].open);
 fail=false;CloseOwned();assert(attempts==2&&!positions[0].open&&positions[1].open&&positions[2].open&&exitIntent==0);}
"""
        with tempfile.TemporaryDirectory() as path:
            path=pathlib.Path(path);source=path/'owned.cpp';binary=path/'owned'
            source.write_text(stubs+'\n'.join(function(n) for n in ['Owned','Position','CloseOwned'])+main)
            subprocess.run(['g++','-std=c++17',str(source),'-o',str(binary)],check=True,capture_output=True,text=True)
            subprocess.run([str(binary)],check=True)

    def test_actual_lot_partial_and_stop_functions(self):
        stubs = r'''
#include <cassert>
#include <cmath>
#include <algorithm>
#include <string>
using string=std::string;
const string _Symbol="XAUUSD";
const int SYMBOL_VOLUME_MIN=1,SYMBOL_VOLUME_STEP=2,SYMBOL_VOLUME_MAX=3,SYMBOL_TRADE_TICK_SIZE=4,SYMBOL_DIGITS=5,ACCOUNT_BALANCE=6;
double minimum=.01,step=.01,maximum=10,tick=.01,balance=2500,balanceUnit=2500,lotPerUnit=.05,riskPerUnit=50;
double SymbolInfoDouble(string,int f){return f==1?minimum:f==2?step:f==3?maximum:tick;}
long SymbolInfoInteger(string,int){return 2;}
double AccountInfoDouble(int){return balance;}
double MathFloor(double n){return std::floor(n);}
double MathCeil(double n){return std::ceil(n);}
double MathMin(double a,double b){return std::min(a,b);}
double NormalizeDouble(double n,int digits){double p=std::pow(10,digits);return std::round(n*p)/p;}
void eq(double a,double b){assert(std::abs(a-b)<1e-8);}
'''
        main = r'''
int main(){
 eq(Lot(),.05);balance=5000;eq(Lot(),.10);balance=1000;eq(Lot(),.02);
 balance=499;eq(Lot(),0);balance=2500;eq(Lot(),.05);
 balance=100000;maximum=1;eq(Lot(),1);
 eq(Partial(.05),.03);eq(Partial(.10),.07);eq(Partial(.01),0);
 minimum=.1;step=.1;eq(Partial(.1),0);eq(Partial(.3),.2);
 eq(RoundStop(3572.359,true),3572.35);eq(RoundStop(3572.351,false),3572.36);
 tick=0;eq(RoundStop(100,true),0);
}
'''
        with tempfile.TemporaryDirectory() as path:
            path = pathlib.Path(path)
            source = path / 'check.cpp'
            source.write_text(stubs + '\n'.join(function(n) for n in ['Volume','Lot','Partial','RoundStop']) + main)
            binary = path / 'check'
            subprocess.run(['g++','-std=c++17',str(source),'-o',str(binary)],check=True,capture_output=True,text=True)
            subprocess.run([str(binary)],check=True)

    def test_actual_remote_risk_lot_and_double_confirmation(self):
        stubs = r"""
#include <cassert>
#include <cmath>
#include <algorithm>
#include <string>
using string=std::string;
const string _Symbol="XAUUSD";
const int SYMBOL_VOLUME_MIN=1,SYMBOL_VOLUME_STEP=2,SYMBOL_VOLUME_MAX=3,ACCOUNT_BALANCE=6,ORDER_TYPE_BUY=1,ORDER_TYPE_SELL=2;
double balance=2500,balanceUnit=2500,lotPerUnit=.05,riskPerUnit=50,minimum=.01,step=.01,maximum=100;
double remaining=1e9;double RemainingDailyRisk(){return remaining;}
bool calc=true;
double SymbolInfoDouble(string,int f){return f==1?minimum:f==2?step:maximum;}
double AccountInfoDouble(int){return balance;}
double MathFloor(double x){return std::floor(x);}double MathMin(double a,double b){return std::min(a,b);}double MathAbs(double x){return std::abs(x);}
double NormalizeDouble(double x,int d){double p=std::pow(10,d);return std::round(x*p)/p;}
bool OrderCalcProfit(int type,string,double lots,double entry,double stop,double &loss){loss=(type==ORDER_TYPE_BUY?stop-entry:entry-stop)*100*lots;return calc;}
"""
        main = r"""
int main(){
 assert(std::abs(RiskLot(100,90,true)-.05)<1e-8);
 assert(std::abs(RiskLot(100,85.23,true)-.03)<1e-8);
 balance=10000;assert(std::abs(RiskLot(100,85.23,true)-.13)<1e-8);
 balance=200000;assert(std::abs(RiskLot(100,114.77,false)-2.70)<1e-8);
 balance=2500;remaining=20;assert(std::abs(RiskLot(100,90,true)-.02)<1e-8);
 remaining=9;assert(RiskLot(100,90,true)==0);remaining=0;assert(RiskLot(100,90,true)==0);
 calc=false;assert(RiskLot(100,90,true)==0);
 string previous="";long last=0;int count=0;
 assert(!ConfirmCommand("BUY:1",1000,2,previous,last,count));
 assert(!ConfirmCommand("BUY:1",1000,2,previous,last,count));
 assert(ConfirmCommand("BUY:1",2000,2,previous,last,count));
 assert(!ConfirmCommand("SELL:2",3000,2,previous,last,count));
 assert(!ConfirmCommand("",0,2,previous,last,count));assert(count==0);
 assert(!ConfirmCommand("EXIT:1",4000,2,previous,last,count));
 assert(ConfirmCommand("EXIT:1",5000,2,previous,last,count));
}
"""
        with tempfile.TemporaryDirectory() as path:
            path=pathlib.Path(path);source=path/'risk.cpp';binary=path/'risk'
            source.write_text(stubs+'\n'.join(function(n) for n in ['Volume','RiskLot','ConfirmCommand'])+main)
            subprocess.run(['g++','-std=c++17',str(source),'-o',str(binary)],check=True,capture_output=True,text=True)
            subprocess.run([str(binary)],check=True)

    def test_actual_broker_only_rr_ladder_and_offline_protection(self):
        stubs = r"""
#include <cassert>
#include <cmath>
#include <algorithm>
#include <string>
#include <map>
using string=std::string;using ulong=unsigned long;
const string _Symbol="XAUUSD";
const int SYMBOL_VOLUME_MIN=1,SYMBOL_VOLUME_STEP=2,SYMBOL_TRADE_TICK_SIZE=3,SYMBOL_DIGITS=4,SYMBOL_TRADE_STOPS_LEVEL=5,SYMBOL_TRADE_FREEZE_LEVEL=6;
const int POSITION_TYPE=1,POSITION_TYPE_BUY=0,POSITION_SL=2,POSITION_TP=3,POSITION_VOLUME=4,ACCOUNT_MARGIN_MODE=7,ACCOUNT_MARGIN_MODE_RETAIL_HEDGING=2;
double _Point=.01,sl=90,tp=0,volume=.05,quote=100;bool buy=true,present=true;int closes=0,partials=0;
string status;std::map<string,double> store;
struct MqlTick{double bid,ask;};
bool SymbolInfoTick(string,MqlTick &q){q.bid=quote;q.ask=quote;return true;}
double SymbolInfoDouble(string,int f){return f==1||f==2||f==3?.01:0;}
long SymbolInfoInteger(string,int f){return f==SYMBOL_DIGITS?2:0;}
long PositionGetInteger(int){return buy?POSITION_TYPE_BUY:1;}
double PositionGetDouble(int f){return f==POSITION_SL?sl:f==POSITION_TP?tp:volume;}
long AccountInfoInteger(int){return ACCOUNT_MARGIN_MODE_RETAIL_HEDGING;}
ulong Position(){return present?1:0;}bool Owned(ulong){return present;}
double Stored(string k){return store[k];}void Save(string k,double v){store[k]=v;}
double MathFloor(double x){return std::floor(x);}double MathCeil(double x){return std::ceil(x);}
double MathMax(double a,double b){return std::max(a,b);}double MathMin(double a,double b){return std::min(a,b);}
double NormalizeDouble(double x,int d){double p=std::pow(10,d);return std::round(x*p)/p;}
bool Filled(){return true;}void CloseOwned(){closes++;present=false;}
struct Trader{bool PositionClosePartial(ulong,double n){volume-=n;partials++;return true;}bool Buy(double,string){return false;}bool Sell(double,string){return false;}bool PositionModify(ulong,double n,double){sl=n;return true;}}tx;
void reset(bool b){buy=b;present=true;closes=0;partials=0;sl=b?90:110;volume=.05;quote=100;store.clear();store["entry"]=100;store["risk"]=10;store["volume"]=.05;store["bestSL"]=sl;}
"""
        main = r"""
int main(){
 reset(true);quote=109;Protect();assert(partials==0&&sl==90);
 quote=110;Protect();assert(partials==1&&std::abs(volume-.02)<1e-8&&sl==100);
 quote=120;Protect();assert(partials==1&&sl==110);
 quote=119;Protect();assert(sl==110&&closes==0);
 quote=110;Protect();assert(closes==1);
 reset(false);quote=90;Protect();assert(partials==1&&sl==100);
 quote=80;Protect();assert(sl==90);quote=70;Protect();assert(sl==80);
 quote=79;Protect();assert(sl==80&&closes==0);quote=80;Protect();assert(closes==1);
}
"""
        with tempfile.TemporaryDirectory() as path:
            path=pathlib.Path(path);source=path/'ladder.cpp';binary=path/'ladder'
            source.write_text(stubs+'\n'.join(function(n) for n in ['Partial','RoundStop','ValidStop','Protect'])+main)
            subprocess.run(['g++','-std=c++17',str(source),'-o',str(binary)],check=True,capture_output=True,text=True)
            subprocess.run([str(binary)],check=True)

    def test_only_configuration_faults_reach_the_trader(self):
        stubs = r"""
#include <cassert>
#include <cmath>
#include <string>
#include <vector>
#include <algorithm>
using string=std::string;using ushort=unsigned short;
const int CP_UTF8=1,WHOLE_ARRAY=-1;
int code=200,error=0,sounds=0,alerts=0;
string bodyText="{\"valid\":true}",status,lastWarning,lastAlert,BASE="https://jenvu.com/";
bool connected=false;
void StringToUpper(string &s){std::transform(s.begin(),s.end(),s.begin(),::toupper);}
int StringFind(string s,string part,int p=0){auto n=s.find(part,p);return n==string::npos?-1:n;}
int StringLen(string s){return s.size();}ushort StringGetCharacter(string s,int i){return s.at(i);}
string StringSubstr(string s,int i,int n){return s.substr(i,n);}
string IntegerToString(long n){return std::to_string(n);}
void StringToCharArray(string s,std::vector<char>&v,int,int,int){v.assign(s.begin(),s.end());v.push_back(0);}
int ArraySize(std::vector<char> v){return v.size();}void ArrayResize(std::vector<char>&v,int n){v.resize(n);}
void ResetLastError(){}int GetLastError(){return error;}
int WebRequest(string,string,string,int,std::vector<char>,std::vector<char>&r,string&){r.assign(bodyText.begin(),bodyText.end());return code;}
string CharArrayToString(std::vector<char> v,int,int,int){return string(v.begin(),v.end());}
template<typename... T>void Comment(T...){ }
template<typename... T>void Print(T...){ }
void alertAdd(){}
void alertAdd(const char* s){lastAlert+=s;}
void alertAdd(const string& s){lastAlert+=s;}
template<typename A,typename...R>void alertAdd(A a,R... r){alertAdd(a);alertAdd(r...);}
template<typename... T>void Alert(T... t){alerts++;lastAlert="";alertAdd(t...);}
bool PlaySound(string){sounds++;return true;}
"""
        main = r"""
int main(){
 assert(GoldSymbol("XAUUSD"));assert(GoldSymbol("XAUUSDm"));assert(GoldSymbol("GOLD.pro"));assert(!GoldSymbol("EURUSD"));assert(!GoldSymbol("BTCUSD"));assert(!GoldSymbol("XAUUSD!"));
 string response;
 // A healthy answer marks the bot connected.
 assert(Post("state","{}",response));assert(connected);
 // WebRequest blocked: one popup + beep, and the popup names the URL to allow.
 code=-1;error=4014;
 assert(!Post("state","{}",response));assert(!connected);
 assert(lastAlert.find("https://jenvu.com")!=string::npos);
 assert(lastAlert.find("Expert Advisors")!=string::npos);
 assert(sounds==1&&alerts==1);
 // The same fault repeating must not spam the trader.
 assert(!Post("state","{}",response));assert(sounds==1&&alerts==1);
 // License or IP refused: a different, still short popup.
 code=403;error=0;
 assert(!Post("state","{}",response));assert(alerts==2&&sounds==2);
 assert(lastAlert.find("License or IP not accepted")!=string::npos);
 assert(status.find("License or IP not accepted")!=string::npos);
 // A plain network blip stays silent: no popup, no beep, the bot just retries.
 code=503;
 assert(!Post("state","{}",response));assert(alerts==2&&sounds==2);
 assert(!connected);
 // Recovery restores the connected flag.
 code=200;bodyText="{\"valid\":true}";
 assert(Post("state","{}",response));assert(connected);
}
"""
        functions = '\n'.join(function(n) for n in ['Warn','Note','GoldSymbol','Value','Post']).replace('char body[],result[];','std::vector<char> body,result;')
        with tempfile.TemporaryDirectory() as path:
            path=pathlib.Path(path);source=path/'errors.cpp';binary=path/'errors'
            source.write_text(stubs+functions+main)
            subprocess.run(['g++','-std=c++17',str(source),'-o',str(binary)],check=True,capture_output=True,text=True)
            subprocess.run([str(binary)],check=True)

    def test_hud_puts_the_connection_word_first(self):
        stubs = r"""
#include <cassert>
#include <cstdio>
#include <string>
using string=std::string;
string status,hudText;
bool connected=false;
double balanceUnit=2500,lotPerUnit=.05;
string DoubleToString(double n,int d){char b[64];snprintf(b,sizeof b,"%.*f",d,n);return string(b);}
double Lot(){return 0.05;}
int positionCount=0;
unsigned long Position(){return positionCount;}
void hudAdd(){}
void hudAdd(const char* s){hudText+=s;}
void hudAdd(const string& s){hudText+=s;}
template<typename A,typename...R>void hudAdd(A a,R... r){hudAdd(a);hudAdd(r...);}
template<typename... T>void Comment(T... t){hudText+="\n";hudAdd(t...);}
"""
        main = r"""
int main(){
 connected=true;status="Waiting for the next Gold M30 signal";positionCount=0;
 Hud();
 assert(hudText.find("Status:  Connected")!=string::npos);
 // "Connected" must be the first connection word on the chart, not buried in a sentence.
 assert(hudText.find("Connected")==hudText.find("Status:  ")+9);
 assert(hudText.find("Mode:    Waiting for the next Gold M30 signal")!=string::npos);
 assert(hudText.find("Trade:   No open trade")!=string::npos);
 assert(hudText.find("Safety:  Broker SL retained; trailing requires MT5 and broker online")!=string::npos);
 hudText="";positionCount=1;Hud();
 assert(hudText.find("Trade:   Open — broker SL and local RR trailing")!=string::npos);
 hudText="";connected=false;Hud();
 assert(hudText.find("Status:  Offline — reconnecting automatically")!=string::npos);
 assert(hudText.find("Connected")==string::npos);
}
"""
        with tempfile.TemporaryDirectory() as path:
            path=pathlib.Path(path);source=path/'hud.cpp';binary=path/'hud'
            source.write_text(stubs+function('Hud')+main)
            subprocess.run(['g++','-std=c++17',str(source),'-o',str(binary)],check=True,capture_output=True,text=True)
            subprocess.run([str(binary)],check=True)

if __name__ == '__main__':
    unittest.main()
