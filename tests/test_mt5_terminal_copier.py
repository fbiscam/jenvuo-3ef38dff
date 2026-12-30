"""Terminal Copier: the EA's real source compiled natively against a mock broker and mock website feed.
Logic checks only, NOT a MetaEditor compile, MT5 run or profit proof."""
import pathlib
import re
import shutil
import subprocess
import tempfile
import unittest

SOURCE = pathlib.Path(__file__).resolve().parents[1] / "resources/mt5/Jenvu Terminal Copier.mq5"

STUBS = r'''
#include <cassert>
#include <cmath>
#include <algorithm>
#include <string>
#include <vector>
#include <map>
#include <cstdio>
using string=std::string; using datetime=long; using ulong=unsigned long; using uint=unsigned int;
typedef int ENUM_ACCOUNT_MARGIN_MODE;
enum { REASON_REMOVE=1, REASON_RECOMPILE, REASON_CHARTCHANGE, REASON_CHARTCLOSE, REASON_PARAMETERS, REASON_ACCOUNT, REASON_CLOSE };
enum { INIT_SUCCEEDED=0, INIT_FAILED=1 };
const int WHOLE_ARRAY=-1, CP_UTF8=65001;
const int SYMBOL_POINT=1,SYMBOL_VOLUME_STEP=2,SYMBOL_VOLUME_MIN=3,SYMBOL_VOLUME_MAX=4,SYMBOL_DIGITS=5,SYMBOL_TRADE_STOPS_LEVEL=6,SYMBOL_TRADE_FREEZE_LEVEL=7;
const int ACCOUNT_LOGIN=1,ACCOUNT_MARGIN_MODE=2,ACCOUNT_TRADE_ALLOWED=3,ACCOUNT_TRADE_EXPERT=4,ACCOUNT_BALANCE=5,ACCOUNT_EQUITY=6;
const int ACCOUNT_MARGIN_MODE_RETAIL_HEDGING=2,TERMINAL_TRADE_ALLOWED=1,MQL_TRADE_ALLOWED=1;
const int POSITION_TYPE_BUY=0,POSITION_TYPE_SELL=1;
const uint TRADE_RETCODE_DONE=10009,TRADE_RETCODE_PLACED=10008,TRADE_RETCODE_DONE_PARTIAL=10010;
template<class A,class B> auto MathMax(A a,B b)->decltype(a+b){return a>b?a:b;}
static double MathAbs(double a){return std::fabs(a);} static double MathFloor(double a){return std::floor(a);}
static double NormalizeDouble(double v,int d){double m=std::pow(10.0,d);return std::round(v*m)/m;}
static const char* conv(const string&s){return s.c_str();} template<class T> static T conv(T v){return v;}
static string fix(string f){size_t p;while((p=f.find("I64"))!=string::npos)f.replace(p,3,"ll");return f;}
template<class... A> static string StringFormat(string f,A... a){char b[4096];snprintf(b,sizeof b,fix(f).c_str(),conv(a)...);return b;}
template<class... A> static void PrintFormat(string,A...){} template<class... A> static void Alert(A...){} static string hud; static void Comment(string s){hud=s;}
static int StringLen(const string&s){return (int)s.size();}
static int StringFind(const string&s,const string&t,int from=0){size_t p=s.find(t,from);return p==string::npos?-1:(int)p;}
static string StringSubstr(const string&s,int a,int n=-1){if(a>=(int)s.size())return "";return n<0?s.substr(a):s.substr(a,n);}
static void StringReplace(string&s,const string&a,const string&b){size_t p=0;while((p=s.find(a,p))!=string::npos){s.replace(p,a.size(),b);p+=b.size();}}
static void StringToUpper(string&s){for(auto&c:s)c=toupper(c);}
static void StringTrimLeft(string&s){s.erase(0,s.find_first_not_of(" \t"));} static void StringTrimRight(string&s){size_t p=s.find_last_not_of(" \t");s.erase(p==string::npos?0:p+1);}
static double StringToDouble(const string&s){return atof(s.c_str());}
static int StringToCharArray(const string&s,std::vector<char>&o,int,int,int){o.assign(s.begin(),s.end());o.push_back(0);return (int)o.size();}
static void ArrayResize(std::vector<char>&o,int n){o.resize(n);}
static string CharArrayToString(const std::vector<char>&o,int,int,int){return string(o.begin(),o.end());}
static void ResetLastError(){}
static string feed, lastUrl; static int feedStatus=200, signalCalls=0;
static int WebRequest(string,string url,string,int,std::vector<char>&,std::vector<char>&result,string&){lastUrl=url;
  if(url.find("/report")!=string::npos){string r="{\"valid\":true}";result.assign(r.begin(),r.end());return 200;}
  signalCalls++;result.assign(feed.begin(),feed.end());return feedStatus;}
static string _Symbol="XAUUSD"; static double bid=3555.20,ask=3555.40,volStep=.01,volMin=.01; static long stops=0,now=1000; static bool autoTrading=true;
struct MqlTick{double bid=0,ask=0;}; static bool SymbolInfoTick(string,MqlTick&t){t.bid=bid;t.ask=ask;return true;}
static double SymbolInfoDouble(string,int f){return f==SYMBOL_POINT?.01:f==SYMBOL_VOLUME_STEP?volStep:f==SYMBOL_VOLUME_MIN?volMin:100;}
static long SymbolInfoInteger(string,int f){return f==SYMBOL_DIGITS?2:f==SYMBOL_TRADE_STOPS_LEVEL?stops:0;}
static long AccountInfoInteger(int f){return f==ACCOUNT_LOGIN?123456:f==ACCOUNT_MARGIN_MODE?ACCOUNT_MARGIN_MODE_RETAIL_HEDGING:1;}
static double AccountInfoDouble(int){return 2500;} static long TerminalInfoInteger(int){return autoTrading;} static long MQLInfoInteger(int){return 1;}
static long TimeLocal(){return now;} static bool EventSetTimer(int){return true;} static void EventKillTimer(){}
static std::map<string,double> gv; static bool GlobalVariableCheck(string k){return gv.count(k);} static double GlobalVariableGet(string k){return gv.at(k);} static void GlobalVariableSet(string k,double v){gv[k]=v;}
struct Pos{ulong ticket,magic;string symbol;int type;double volume,open,sl,tp;};
static std::vector<Pos> positions; static int selected=-1; static int opens=0,closes=0; static bool failClose=false;
struct CPositionInfo{bool SelectByIndex(int i){selected=i;return i>=0&&i<(int)positions.size();}
 ulong Magic(){return positions[selected].magic;} string Symbol(){return positions[selected].symbol;} ulong Ticket(){return positions[selected].ticket;}
 int PositionType(){return positions[selected].type;} double PriceOpen(){return positions[selected].open;} double Volume(){return positions[selected].volume;}
 double StopLoss(){return positions[selected].sl;} double TakeProfit(){return positions[selected].tp;}};
struct CTrade{uint code=TRADE_RETCODE_DONE; ulong magic=0;
 void SetExpertMagicNumber(ulong m){magic=m;} void SetDeviationInPoints(int){} void SetTypeFillingBySymbol(string){}
 bool Buy(double v,string s,double,double sl,double tp,string){opens++;positions.push_back({(ulong)(100+opens),magic,s,POSITION_TYPE_BUY,v,ask,sl,tp});code=TRADE_RETCODE_DONE;return true;}
 bool Sell(double v,string s,double,double sl,double tp,string){opens++;positions.push_back({(ulong)(100+opens),magic,s,POSITION_TYPE_SELL,v,bid,sl,tp});code=TRADE_RETCODE_DONE;return true;}
 bool PositionClose(ulong t){if(failClose){code=10018;return false;}for(size_t i=0;i<positions.size();i++)if(positions[i].ticket==t){positions.erase(positions.begin()+i);closes++;code=TRADE_RETCODE_DONE;return true;}return false;}
 bool PositionClosePartial(ulong t,double v){for(auto&p:positions)if(p.ticket==t){p.volume-=v;code=TRADE_RETCODE_DONE;return true;}return false;}
 bool PositionModify(ulong t,double sl,double tp){for(auto&p:positions)if(p.ticket==t){p.sl=sl;p.tp=tp;code=TRADE_RETCODE_DONE;return true;}return false;}
 uint ResultRetcode(){return code;}};
static int PositionsTotal(){return (int)positions.size();}
'''

CHECKS = r'''
static bool near(double a,double b){return std::fabs(a-b)<1e-6;}
static string sig(long id,const char*side,double entry,double sl,bool open,bool enter,bool r1=false,int locked=0,const char*why=""){
  return StringFormat("{\"valid\":true,\"plan\":\"pro\",\"fresh\":true,\"has_signal\":true,\"sig_id\":%ld,\"side\":\"%s\",\"entry\":%.2f,\"sl\":%.2f,\"stop\":%.2f,\"open\":%s,\"r1\":%s,\"locked_r\":%d,\"enter\":%s,\"exit_reason\":\"%s\"}",
    id,side,entry,sl,sl,open?"true":"false",r1?"true":"false",locked,enter?"true":"false",why);}
static void tick(double b){bid=b;ask=b+.20;OnTick();}
static void poll(){now+=5;OnTimer();}
int main(){
  MyIP=" 1.2.3.4 ";
  // pure rules
  assert(ReachedStep(true,100,107.9,8)==0); assert(ReachedStep(true,100,108,8)==1); assert(ReachedStep(false,100,84,8)==2);
  assert(near(StepStop(true,100,8,1),100)); assert(near(StepStop(true,100,8,3),116)); assert(near(StepStop(false,100,8,2),92));
  assert(ServerStep(false,3)==0); assert(ServerStep(true,0)==1); assert(ServerStep(true,2)==3);
  assert(near(PartialVolume(.05,.01,.01),.03)); assert(PartialVolume(.01,.01,.01)==0); assert(near(PartialVolume(.02,.01,.01),.01));
  assert(IsGoldSymbol("XAUUSDm")); assert(IsGoldSymbol("Gold.pro")); assert(!IsGoldSymbol("EURUSD"));

  // refused license: attached, no entry
  feed="{\"valid\":false,\"reason\":\"ip_mismatch\"}"; assert(OnInit()==INIT_SUCCEEDED); assert(positions.empty()); assert(g_status=="Refused: ip_mismatch");
  // paused / late signal: server says enter:false -> never opened
  feed=sig(1000,"BUY",3555.29,3547.47,true,false); poll(); assert(positions.empty());
  // website unreachable -> no entry
  feed=sig(1000,"BUY",3555.29,3547.47,true,true); feedStatus=-1; poll(); assert(positions.empty()); feedStatus=200;
  // broker price too far from the Terminal entry -> skipped
  bid=3561.0; ask=3561.2; poll(); assert(positions.empty());
  // AutoTrading off -> waits
  bid=3555.20; ask=3555.40; autoTrading=false; poll(); assert(positions.empty()); autoTrading=true;
  // allowed entry: one BUY, SL the Terminal risk (7.82) below the fill
  poll(); assert(positions.size()==1 && opens==1); assert(near(positions[0].open,3555.40)); assert(near(positions[0].sl,3547.58)); assert(near(positions[0].volume,.05));
  poll(); poll(); assert(opens==1);                       // same signal never opens twice
  tick(3562.0); assert(near(positions[0].volume,.05));    // below +1R: untouched
  tick(3563.30);                                          // +1R on broker price
  assert(near(positions[0].volume,.02)); assert(near(positions[0].sl,3555.40));
  tick(3560.0); assert(near(positions[0].sl,3555.40)); assert(near(positions[0].volume,.02)); // no second booking, stop never back
  tick(3571.10); assert(near(positions[0].sl,3563.22));   // +2R locks +1R
  tick(3565.0); assert(near(positions[0].sl,3563.22));
  // Terminal exit closes the rest; the same signal cannot reopen even if still marked enter
  feed=sig(1000,"BUY",3555.29,3547.47,false,true,true,1,"Fresh swing"); poll(); assert(positions.empty()); assert(closes==1);
  poll(); assert(opens==1);
  // broker stop-out, then feed still open for that id: no re-entry
  feed=sig(2000,"SELL",3560.90,3567.67,true,true); bid=3560.80; ask=3561.00; poll(); assert(positions.size()==1 && positions[0].type==POSITION_TYPE_SELL);
  assert(near(positions[0].sl,3567.57));
  positions.clear(); tick(3568.0); poll(); assert(positions.empty() && opens==2);
  // newer Terminal trade closes the held one, with retry while the broker refuses
  feed=sig(3000,"BUY",3555.29,3547.47,true,true); bid=3555.20; ask=3555.40; poll(); assert(positions.size()==1 && opens==3);
  failClose=true; feed=sig(4000,"SELL",3555.00,3562.00,true,false); poll(); assert(positions.size()==1);
  feed=sig(3000,"BUY",3555.29,3547.47,true,true); poll(); assert(positions.size()==1);  // close stays latched
  failClose=false; now+=1; OnTick(); assert(positions.empty());
  // Terminal saw +1R first (feed difference): book 70% and stop to entry
  feed=sig(5000,"BUY",3555.29,3547.47,true,true); poll(); assert(positions.size()==1 && opens==4);
  feed=sig(5000,"BUY",3555.29,3547.47,true,false,true,0); bid=3560.0; ask=3560.2; poll();
  assert(near(positions[0].volume,.02)); assert(near(positions[0].sl,3555.40));
  // unrelated manual trade is never touched
  positions.push_back({999,0,"XAUUSD",POSITION_TYPE_BUY,1.0,3500,0,0});
  feed=sig(5000,"BUY",3555.29,3547.47,false,false,true,0,"Breakeven"); poll(); assert(positions.size()==1 && positions[0].ticket==999);
  puts("ok"); return 0; }
'''


class TerminalCopierTest(unittest.TestCase):
    @unittest.skipUnless(shutil.which("g++"), "g++ required")
    def test_copier_logic(self):
        src = SOURCE.read_text()
        src = re.sub(r"^#(property|include).*$", "", src, flags=re.M)
        src = re.sub(r"^input group.*$", "", src, flags=re.M)
        src = re.sub(r"^input\s+", "static ", src, flags=re.M)
        src = src.replace("char post[], result[];", "std::vector<char> post, result;")
        with tempfile.TemporaryDirectory() as tmp:
            cpp = pathlib.Path(tmp) / "t.cpp"
            cpp.write_text(STUBS + src + CHECKS)
            exe = pathlib.Path(tmp) / "t"
            build = subprocess.run(["g++", "-std=c++17", "-w", "-o", str(exe), str(cpp)], capture_output=True, text=True)
            self.assertEqual(build.returncode, 0, build.stderr[:4000])
            run = subprocess.run([str(exe)], capture_output=True, text=True)
            self.assertEqual(run.returncode, 0, run.stdout + run.stderr)


if __name__ == "__main__":
    unittest.main()
