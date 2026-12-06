"""v8.09 H1 swing engine: the EA's actual MQL predicates compiled natively.
These are logic checks only, NOT a MetaEditor compile, MT5 backtest or profit proof."""
import pathlib
import re
import shutil
import subprocess
import tempfile
import unittest

SOURCE = pathlib.Path(__file__).resolve().parents[1] / "resources/mt5/Jenvu EA.mq5"

CHECKS = r'''
static JBars mk(std::vector<std::array<double,4>> rows){ JBars b; b.n=(int)rows.size();
  for(int i=0;i<b.n;i++){b.o[i]=rows[i][0];b.h[i]=rows[i][1];b.l[i]=rows[i][2];b.c[i]=rows[i][3];b.t[i]=100000-i*3600;} return b; }
static bool near(double a,double b){return std::fabs(a-b)<1e-9;}
int main(){
  // series order: 0 forming, 1 confirmation candle, 2 swing candle, 3.. history
  std::vector<std::array<double,4>> base(30,{9.4,10.0,9.0,9.5});
  auto sweep=base; sweep[0]={9.0,9.1,8.9,9.0}; sweep[1]={9.5,9.6,8.9,9.0}; sweep[2]={9.6,11.0,9.4,9.5};
  JBars s=mk(sweep);
  assert(DetectSwing(s)==1);
  assert(SweepVerdict(s,true)==2);          // took 10-bar high, closed back inside, wick >= 1.5x body
  assert(PriceActionVerdict(s,true)==1);    // pin rejection with sellers in control
  auto noSweep=sweep; noSweep[2]={9.6,9.95,9.4,9.5}; for(int k=3;k<30;k++) noSweep[k]={9.4,9.9,9.0,9.5};
  assert(SweepVerdict(mk(noSweep),true)==0);
  auto beaten=sweep; beaten[5]={9.4,11.5,9.0,9.5}; assert(DetectSwing(mk(beaten))==0); // older bar higher
  auto noReverse=sweep; noReverse[1]={9.5,9.9,9.4,9.8}; assert(DetectSwing(mk(noReverse))==0); // bar1 closes above swing close
  auto buyers=sweep; buyers[1]={9.0,9.6,8.9,9.55}; buyers[2]={9.6,11.0,9.4,10.9};
  assert(PriceActionVerdict(mk(buyers),true)==0); // buyers hold the high: no sell price action
  assert(IsAllowedChartTimeframe(PERIOD_H1)); assert(!IsAllowedChartTimeframe(15));
  assert(near(StopPrice(true,1.0850,1.0870,0.0002,0.0008),1.0848));
  assert(near(StopPrice(true,1.0868,1.0870,0.0002,0.0008),1.0862));
  assert(near(StopPrice(false,1.0900,1.0880,0.0002,0.0008),1.0902));

  assert(!IsWeekendBlock(5,19)); assert(IsWeekendBlock(5,20)); assert(IsWeekendBlock(6,10));
  assert(IsWeekendBlock(0,21)); assert(!IsWeekendBlock(0,22)); assert(!IsWeekendBlock(1,0));
  assert(!WeekendBlockedFor(2,true,5,20));assert(!WeekendBlockedFor(2,true,6,12));assert(!WeekendBlockedFor(2,true,0,21));
  assert(WeekendBlockedFor(2,false,6,12));assert(WeekendBlockedFor(1,true,6,12));assert(WeekendBlockedFor(0,true,0,21));
  assert(AccountCapacityAllows(10000,PlanAccountCapacity("pro")));assert(!AccountCapacityAllows(10001,PlanAccountCapacity("pro")));assert(AccountCapacityAllows(400000,PlanAccountCapacity("vip")));assert(!AccountCapacityAllows(400001,PlanAccountCapacity("vip")));
  assert(BotStatusCode(false,true,false,true,true,false,true,false)==0);
  assert(BotStatusCode(false,true,false,true,true,false,true,true)==1);
  assert(BotStatusCode(true,true,false,true,true,false,true,false)==2);
  assert(BotStatusCode(false,false,false,true,true,false,true,false)==3);
  assert(BotStatusCode(false,true,true,true,true,false,true,false)==4);
  assert(BotStatusCode(false,true,false,false,true,false,true,false)==5);
  assert(BotStatusCode(false,true,false,true,false,false,true,false)==6);
  assert(BotStatusCode(false,true,false,true,true,true,true,false)==7);
  assert(BotStatusCode(false,true,false,true,true,false,false,false)==8);
  assert(ValidPlanTarget("pro",1));assert(ValidPlanTarget("elite",1.5));assert(ValidPlanTarget("ultra",2));assert(ValidPlanTarget("premium",2));assert(ValidPlanTarget("vip",2));assert(ValidPlanTarget("free",0));
  assert(!ValidPlanTarget("unknown",1));assert(!ValidPlanTarget("pro",0));assert(!ValidPlanTarget("vip",2.1));assert(!ValidPlanTarget("free",1));
  assert(near(PercentageTargetUsd(1,2500),25));assert(near(PercentageTargetUsd(1.5,2500),37.5));assert(near(PercentageTargetUsd(2,2500),50));
  assert(near(PercentageTargetUsd(1,100),1));assert(near(PercentageTargetUsd(0,2500),5));
  assert(BrokerSessionContains(6,10,6,0,0));assert(!BrokerSessionContains(0,10,6,0,0));
  assert(BrokerSessionContains(0,3600,6,82800,7200));assert(!BrokerSessionContains(0,7200,6,82800,7200));
  assert(!DailyLossHit(-112.49,2500)); assert(DailyLossHit(-112.5,2500));
  assert(near(DailyTargetUsd(5,2500),5)); assert(near(DailyTargetUsd(10,2500),10)); assert(near(DailyTargetUsd(10,100),10)); assert(near(DailyTargetUsd(5,5000),10));
  assert(near(DailyTargetUsd(20,2500),20)); assert(near(DailyTargetUsd(20,7500),60)); assert(near(TierLots(1,100),.01)); assert(near(TierLots(1,500),.02)); assert(near(TierLots(2,1000),.03)); assert(near(TierLots(1,2500),.03)); assert(near(TierLots(2,2000),.05)); assert(near(TierLots(1,5000),.06));
  assert(SwingDeepEnough(1.2,1.0)); assert(!SwingDeepEnough(1.19,1.0)); assert(!SwingDeepEnough(5,0));
  assert(IsReportDue(100,0)); assert(!IsReportDue(159,100)); assert(IsReportDue(160,100));
  assert(LicenseAttemptDue(100,99,true)); assert(!LicenseAttemptDue(100,99,false));
  assert(LicenseAttemptDue(100,0,false)); assert(LicenseAttemptDue(160,100,false));
  assert(RetryLicenseRequest(-1,false,false)); assert(RetryLicenseRequest(503,false,false));
  assert(RetryLicenseRequest(429,false,false)); assert(RetryLicenseRequest(200,true,false));
  assert(!RetryLicenseRequest(200,false,false)); assert(!RetryLicenseRequest(-1,false,true));
  assert(!RetryLicenseRequest(403,false,false));
  assert(CanUseCachedLicense(1000,900,true)); assert(!CanUseCachedLicense(1000,900,false));
  assert(!CanUseCachedLicense(900+86400,900,true));
  return 0; }
'''

# Native mocks for broker I/O only; production ProcessClosedCandle/TrySwingEntry run unchanged.
FLOW_STUBS = r"""
using string=std::string; using datetime=long;
struct MqlDateTime {int day_of_week=1; int hour=10;};
struct CPositionInfo {};
const string _Symbol="EURUSD"; const int _Digits=5; const double _Point=0.00001;
const int SYMBOL_ASK=1, SYMBOL_BID=2, SYMBOL_TRADE_STOPS_LEVEL=3;
const int ACCOUNT_MARGIN_MODE=4, ACCOUNT_MARGIN_MODE_RETAIL_HEDGING=2;
const int ACCOUNT_BALANCE=5; static double AccountInfoDouble(int){return 2500;}
static long AccountInfoInteger(int){return ACCOUNT_MARGIN_MODE_RETAIL_HEDGING;}
static bool PositionSelect(string){return false;}
const unsigned TRADE_RETCODE_DONE=10009, TRADE_RETCODE_DONE_PARTIAL=10010, TRADE_RETCODE_PLACED=10008;
static double quote=9.0, lastSL=0, lastTP=0; static int opened=0, orders=0, exits=0;
static unsigned response=TRADE_RETCODE_DONE; static bool requestOK=true;
static std::map<string,double> globals;
struct CTrade {
 bool Buy(double,string,double,double sl,double tp,string){orders++;lastSL=sl;lastTP=tp;if(requestOK&&response==TRADE_RETCODE_DONE)opened=1;return requestOK;}
 bool Sell(double,string,double,double sl,double tp,string){orders++;lastSL=sl;lastTP=tp;if(requestOK&&response==TRADE_RETCODE_DONE)opened=-1;return requestOK;}
 unsigned ResultRetcode(){return response;} string ResultRetcodeDescription(){return "mock";}
};
static JBars inputBars;
static bool LoadBars(int,JBars &b){b=inputBars;return true;}
static bool GlobalVariableCheck(string k){return globals.count(k)>0;}
static double GlobalVariableGet(string k){return globals.at(k);}
static void GlobalVariableSet(string k,double v){globals[k]=v;}
static void GlobalVariablesFlush(){}
static string GvKey(string k){return "JENVU_"+k+"_123_9244";}
static bool IsDayLocked(){return false;}
static void TimeGMT(MqlDateTime &d){d.day_of_week=1;d.hour=10;}
static long TimeGMT(){return 100000;}
static long TimeTradeServer(){return 100000;}
static bool brokerOpen=true; static bool IsBrokerMarketOpen(){return brokerOpen;}
static bool localNews=false; static bool HighImpactNews(string,long,long){return localNews;}
static int CountOpenPositions(){return opened==0?0:1;}
static int OpenDirection(){return opened;}
static void CloseAllPositions(string){opened=0;exits++;}
static double SymbolInfoDouble(string,int){return quote;}
static long SymbolInfoInteger(string,int){return 0;}
static double NormalizeDouble(double v,int){return v;}
static double RiskLot(bool,double,double){return 0.1;}
static string DoubleToString(double v,int){return std::to_string(v);}
template<class... Args> static void PrintFormat(string,Args...){}
static string StringFormat(const char *fmt,...){char buf[512];va_list a;va_start(a,fmt);vsnprintf(buf,sizeof(buf),fmt,a);va_end(a);return buf;}
"""

FLOW_CHECKS = r"""
static JBars mk(std::vector<std::array<double,4>> rows){JBars b;b.n=rows.size();
 for(int i=0;i<b.n;i++){b.o[i]=rows[i][0];b.h[i]=rows[i][1];b.l[i]=rows[i][2];b.c[i]=rows[i][3];b.t[i]=100000-i*3600;}return b;}
static JBars next(JBars b,std::array<double,4> reaction){
 for(int i=b.n-1;i>0;i--){b.o[i]=b.o[i-1];b.h[i]=b.h[i-1];b.l[i]=b.l[i-1];b.c[i]=b.c[i-1];b.t[i]=b.t[i-1];}
 b.t[0]+=3600;b.o[1]=reaction[0];b.h[1]=reaction[1];b.l[1]=reaction[2];b.c[1]=reaction[3];return b;}
static void reset(){globals.clear();orders=0;opened=0;exits=0;response=TRADE_RETCODE_DONE;requestOK=true;
 g_last_traded_swing_time=0;g_pending_swing=0;g_pending_swing_time=0;g_last_swing_high=12;g_last_swing_low=7;
 g_license_verified=true;localNews=false;brokerOpen=true;g_min_sl=0.1;g_sl_buffer=0.2;quote=9.0;}
static JBars fast(){std::vector<std::array<double,4>> rows(30,{9.4,10,9,9.5});
 rows[0]={9,9.1,8.9,9};rows[1]={9.5,9.6,8.9,9};rows[2]={9.6,11,9.4,9.5};return mk(rows);}
static JBars pause(){std::vector<std::array<double,4>> rows(30,{9.4,10,9,9.5});
 rows[0]={9.7,9.9,9.5,9.7};rows[1]={9.8,9.9,9.5,9.7};rows[2]={9.5,10.5,8.5,9.8};return mk(rows);}
int main(int argc,char**argv){assert(argc==2);string rule=argv[1];reset();
 if(rule=="fast_no_duplicate"){
  inputBars=fast();ProcessClosedCandle();assert(orders==1);assert(g_last_traded_swing_time==inputBars.t[2]);
  assert(std::fabs(lastSL-11.2)<1e-9);opened=0;inputBars=next(inputBars,{9.5,9.6,8.8,9});ProcessClosedCandle();assert(orders==1);
 }else if(rule=="delayed_engulf"){
  inputBars=pause();assert(DetectSwing(inputBars)==1);assert(PriceActionVerdict(inputBars,true)==0);assert(SweepVerdict(inputBars,true)==0);
  ProcessClosedCandle();assert(orders==0);long swingTime=inputBars.t[2];assert(g_pending_swing_time==swingTime);
  inputBars=next(inputBars,{9.8,9.9,8.8,9.0});assert(DetectSwingAt(inputBars,3)==1);
  // Engulfing alone is insufficient: this close has only 51.43% seller control.
  assert(PriceActionVerdict(inputBars,true,3)==0);
  inputBars.l[1]=8.7;inputBars.c[1]=8.8; // 55.56% sellers, now above the 55% gate
  assert(PriceActionVerdict(inputBars,true,3)==2);
  ProcessClosedCandle();assert(orders==1);assert(g_last_traded_swing_time==swingTime);assert(std::fabs(lastSL-10.7)<1e-9);
 }else if(rule=="delayed_strong"){
  inputBars=pause();ProcessClosedCandle();inputBars=next(inputBars,{9.2,9.3,7.8,8.0});
  assert(PriceActionVerdict(inputBars,true,3)==3);ProcessClosedCandle();assert(orders==1);
 }else if(rule=="delayed_sweep"){
  inputBars=pause();inputBars.o[2]=10.1;inputBars.c[2]=10.1; // no pin, first small body does not displace
  assert(SweepVerdict(inputBars,true)==0);ProcessClosedCandle();assert(orders==0);
  inputBars=next(inputBars,{9.7,9.8,8.8,9.0});assert(SweepVerdict(inputBars,true,3)==1);
  ProcessClosedCandle();assert(orders==1);
 }else if(rule=="wick_retake"){
  inputBars=pause();ProcessClosedCandle();inputBars=next(inputBars,{9.8,10.6,8.8,9.0});
  ProcessClosedCandle();assert(orders==0);assert(g_pending_swing==0);
 }else if(rule=="pause_wick_retake"){
  inputBars=pause();inputBars.h[1]=10.6;ProcessClosedCandle();assert(g_pending_swing==0);
  // Avoid confirming the retaking candle as an entirely new swing.
  inputBars=next(inputBars,{10.0,10.1,9.7,9.8});assert(DetectSwing(inputBars)==0);
  ProcessClosedCandle();assert(orders==0);
 }else if(rule=="retake_new_swing"){
  inputBars=pause();inputBars.h[1]=10.6;long invalidatedTime=inputBars.t[2];
  ProcessClosedCandle();assert(g_pending_swing==0);assert(orders==0);
  inputBars=next(inputBars,{9.8,9.9,8.8,9.0});assert(DetectSwing(inputBars)==1);
  ProcessClosedCandle();assert(orders==1);assert(g_last_traded_swing_time==inputBars.t[2]);
  assert(g_last_traded_swing_time!=invalidatedTime);assert(std::fabs(lastSL-10.8)<1e-9);
 }else if(rule=="expires"){
  inputBars=pause();ProcessClosedCandle();inputBars=next(inputBars,{9.7,9.9,9.5,9.6});
  ProcessClosedCandle();assert(orders==0);assert(g_pending_swing==0);
  inputBars=next(inputBars,{9.8,9.9,8.8,9.0});ProcessClosedCandle();assert(orders==0);
 }else if(rule=="restart_guard"){
  inputBars=fast();ProcessClosedCandle();assert(orders==1);opened=0;g_last_traded_swing_time=0;
  assert(!TrySwingEntry(inputBars,1,2,"LH",4));assert(orders==1);assert(g_last_traded_swing_time==inputBars.t[2]);
 }else if(rule=="refused_order"){
  inputBars=fast();response=10019;ProcessClosedCandle();assert(orders==1);assert(g_last_traded_swing_time==0);
  assert(!GlobalVariableCheck(TradedSwingKey()));assert(g_pending_swing==0);
 }else if(rule=="blocked_no_queue"){
  inputBars=fast();opened=1; // an opposite swing must never close the existing BUY
  ProcessClosedCandle();assert(opened==1);assert(exits==0);assert(orders==0);assert(g_pending_swing==0);opened=0;
  inputBars=next(inputBars,{9.5,9.6,8.8,9});ProcessClosedCandle();assert(orders==0);
 }else if(rule=="sell_no_label_exit"){
  inputBars=fast();for(int i=0;i<inputBars.n;i++){double o=inputBars.o[i],h=inputBars.h[i],l=inputBars.l[i],c=inputBars.c[i];
   inputBars.o[i]=20-o;inputBars.h[i]=20-l;inputBars.l[i]=20-h;inputBars.c[i]=20-c;}
  opened=-1;assert(DetectSwing(inputBars)==-1);ProcessClosedCandle();assert(opened==-1);assert(exits==0);assert(orders==0);
 }else if(rule=="buy_delayed"){
  inputBars=pause();for(int i=0;i<inputBars.n;i++){double o=inputBars.o[i],h=inputBars.h[i],l=inputBars.l[i],c=inputBars.c[i];
   inputBars.o[i]=20-o;inputBars.h[i]=20-l;inputBars.l[i]=20-h;inputBars.c[i]=20-c;}
  g_last_swing_high=13;g_last_swing_low=8;quote=11;ProcessClosedCandle();assert(g_pending_swing==-1);
  inputBars=next(inputBars,{10.2,11.2,10.1,11});ProcessClosedCandle();assert(orders==1);assert(opened==1);assert(std::fabs(lastSL-9.3)<1e-9);
 }else if(rule=="closed_only"){
  inputBars=pause();ProcessClosedCandle();inputBars=next(inputBars,{9.8,9.9,8.8,9.0});inputBars.h[0]=100;inputBars.l[0]=0;
  ProcessClosedCandle();assert(orders==1);
 }else if(rule=="shifted_left"){
  inputBars=next(pause(),{9.8,9.9,8.8,9});assert(DetectSwingAt(inputBars,3)==1);
  inputBars.h[10]=10.6;assert(DetectSwingAt(inputBars,3)==0);
 }else if(rule=="delayed_duplicate"){
  inputBars=pause();ProcessClosedCandle();globals[TradedSwingKey()]=inputBars.t[2];
  inputBars=next(inputBars,{9.8,9.9,8.8,9});ProcessClosedCandle();assert(orders==0);
 }else if(rule=="sweep_failed_reclaim"){
  inputBars=pause();inputBars=next(inputBars,{10.2,10.3,8.8,9});inputBars.c[2]=10.1;
  assert(SweepVerdict(inputBars,true,3)==0);
 }else if(rule=="cap_gold"||rule=="cap_btc"||rule=="cap_eur"){
  inputBars=fast();g_symbol_kind=rule=="cap_gold"?1:rule=="cap_btc"?2:0;SetupSymbolRules();
  // Scale the real confirmed sell setup to each market; wick exceeds its cap.
  double scale=g_symbol_kind==1?10:g_symbol_kind==2?1000:0.01;
  for(int i=0;i<inputBars.n;i++){inputBars.o[i]*=scale;inputBars.h[i]*=scale;inputBars.l[i]*=scale;inputBars.c[i]*=scale;}
  g_last_swing_high*=scale;g_last_swing_low*=scale;quote=9*scale;ProcessClosedCandle();assert(orders==1&&opened==-1);
  double expected=g_symbol_kind==1?6.50:g_symbol_kind==2?350:0.0018;
  assert(std::fabs(lastSL-quote-expected)<1e-9);assert(std::fabs(lastTP-(quote-3*expected))<1e-9);
 }else if(rule=="capacity_entry"||rule=="license_refused_entry"||rule=="local_news_entry"||rule=="broker_closed_entry"){
  inputBars=fast();
  if(rule=="capacity_entry")g_plan_capacity=2000;
  if(rule=="license_refused_entry")g_license_verified=false;
  if(rule=="local_news_entry")localNews=true;
  if(rule=="broker_closed_entry")brokerOpen=false;
  ProcessClosedCandle();assert(orders==0);
 }else if(rule=="legacy_remote_command_ignored"){
  inputBars=fast();globals[GvKey("ADMIN_CLOSE")]=1;
  ProcessClosedCandle();assert(orders==1);
 }else if(rule=="no_external_settings_needed"){
  inputBars=fast();ProcessClosedCandle();assert(orders==1);
 }else {assert(false);}return 0;}
"""


class H1Engine(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = SOURCE.read_text()
        s = cls.source
        pure = s[s.index("//--- INTERNAL CONSTANTS"):s.index("// END PURE PREDICATES")]
        compiler = shutil.which("g++") or shutil.which("clang++")
        if compiler is None:
            raise RuntimeError("Native C++ compiler unavailable")
        cls.temp = tempfile.TemporaryDirectory()
        root = pathlib.Path(cls.temp.name)
        cpp = root / "engine.cpp"
        cpp.write_text("#include <cassert>\n#include <cmath>\n#include <vector>\n#include <array>\n#include <algorithm>\n#include <string>\nusing string=std::string;\n"
                       "#define PERIOD_H1 16385\n"
                       "double MathMax(double a,double b){return std::max(a,b);}\n"
                       "double MathMin(double a,double b){return std::min(a,b);}\n"
                       "double MathAbs(double a){return std::fabs(a);}\n"
                       "double MathFloor(double a){return std::floor(a);}\n" + pure + CHECKS)
        binary = root / "engine"
        subprocess.run([compiler, "-std=c++17", str(cpp), "-o", str(binary)], check=True)
        cls.binary = binary
        flow_cpp = root / "flow.cpp"
        prefix = cpp.read_text().split(pure)[0]
        state = s[s.index("CTrade         m_trade;"):s.index("string CompactJson")]
        swing_name = s[s.index("string SwingName("):s.index("bool LoadBars(")]
        flow = s[s.index("// GvKey scopes"):s.index("// MT5 EVENTS")]
        flow_cpp.write_text(prefix + "#include <string>\n#include <map>\n#include <cstdarg>\n#include <cstdio>\n" +
                            pure + FLOW_STUBS + state + s[s.index("bool IsNewsBlackoutTime()"):s.index("// DAY ACCOUNTING")] + s[s.index("void SetupSymbolRules()"):s.index("string SwingName(")] + swing_name + flow + FLOW_CHECKS)
        cls.flow_binary = root / "flow"
        subprocess.run([compiler, "-std=c++17", str(flow_cpp), "-o", str(cls.flow_binary)], check=True)

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()

    def test_actual_predicates(self):
        subprocess.run([str(self.binary)], check=True)

    def test_only_two_inputs(self):
        self.assertEqual(re.findall(r"^input\s+\w+\s+(\w+)", self.source, re.M), ["MyIP", "InpMagic"])

    def test_license_needs_valid_and_known_plan(self):
        self.assertIn('res == 200 && JsonTrue(response, "valid") && knownPlan', self.source)

    def test_single_entry_order_no_cluster(self):
        for token in ("CLUSTER", "g_ticket_order", "TP1_PIPS"):
            self.assertNotIn(token, self.source)
        self.assertEqual(self.source.count("m_trade.Buy("), 1)
        self.assertEqual(self.source.count("m_trade.Sell("), 1)

    def test_risk_and_guards(self):
        for line in ("#define RISK_PCT                 1.5", "#define DAILY_LOSS_PCT           4.5",
                     "#define MAX_CONSECUTIVE_LOSSES   2", "#define FRIDAY_FLAT_HOUR_UTC     20",
                     "#define NEWS_BEFORE_MINUTES      45", "#define NEWS_AFTER_MINUTES       30"):
            self.assertIn(line, self.source)

    def test_max_sl_clamp_caps_distance(self):
        for v in ("g_max_sl = 0.0018;", "g_max_sl = 6.50;", "g_max_sl = 350.0;"):
            self.assertIn(v, self.source)
        self.assertIn("SL clamped to max cap", self.source)
        body = self.source[self.source.index("double risk = MathAbs(entry - sl);"):]
        self.assertLess(body.index("risk > g_max_sl"), body.index("RiskLot("))

    def test_chart_gate_before_network(self):
        init = self.source[self.source.index("int OnInit()"):]
        self.assertLess(init.index("SymbolKind(_Symbol)"), init.index("CheckLicenseAndUpdatePlan(true)"))
        self.assertLess(init.index("IsAllowedChartTimeframe"), init.index("CheckLicenseAndUpdatePlan(true)"))


# One independently runnable native test for each rule; no markup/copy/snapshot assertions.
def flow_test(rule):
    def check(self):
        subprocess.run([str(self.flow_binary), rule], check=True)
    return check

for rule in ("fast_no_duplicate", "delayed_engulf", "delayed_strong", "delayed_sweep",
             "wick_retake", "pause_wick_retake", "retake_new_swing", "expires", "restart_guard", "refused_order",
             "blocked_no_queue", "sell_no_label_exit", "buy_delayed", "closed_only", "shifted_left", "delayed_duplicate",
             "sweep_failed_reclaim", "cap_gold", "cap_btc", "cap_eur", "capacity_entry", "license_refused_entry", "local_news_entry", "broker_closed_entry", "legacy_remote_command_ignored", "no_external_settings_needed"):
    setattr(H1Engine, "test_flow_" + rule, flow_test(rule))


if __name__ == "__main__":
    unittest.main()
