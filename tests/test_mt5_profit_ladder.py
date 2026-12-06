"""Actual v8.07 MQL ladder + OnTick with native broker mocks, not an MT5 certification."""
import pathlib
import shutil
import subprocess
import tempfile
import unittest

from test_mt5_partial_profit import STUBS

SOURCE = pathlib.Path(__file__).resolve().parents[1] / 'resources/mt5/Jenvu EA.mq5'

MOCKS = STUBS.replace(
    'static bool OrderCalcProfit(int,string,double,double,double,double &result){profitCalculations++;result=-oneLotLoss;return true;}',
    'static double contract=100; static bool calcFail=false;\n'
    'static bool OrderCalcProfit(int type,string,double volume,double entry,double exit,double &result){'
    'profitCalculations++;result=(type==0?exit-entry:entry-exit)*volume*contract;return !calcFail;}'
).replace(
    'double TakeProfit(){return positions[selected].tp;} double Profit(){return 7;} double Swap(){return 0;}',
    'double TakeProfit(){return positions[selected].tp;} double Profit(){auto&p=positions[selected];'
    'return (p.type==0?bid-p.entry:p.entry-ask)*p.volume*contract;} double Swap(){return swap;}'
).replace(
    'struct CPositionInfo{', 'static double swap=0;\nstruct CPositionInfo{'
).replace(
    'uint ResultRetcode(){return code;}',
    'void SetExpertMagicNumber(ulong){} void SetDeviationInPoints(int){} void SetTypeFillingBySymbol(string){}\n' +
    'bool PositionClose(ulong t){closes++;if(failClose){code=10019;return false;}'
    'for(int i=0;i<(int)positions.size();i++)if(positions[i].ticket==t){'
    'if(fillFraction<1){positions[i].volume*=1-fillFraction;code=TRADE_RETCODE_DONE_PARTIAL;return true;}'
    'positions.erase(positions.begin()+i);code=TRADE_RETCODE_DONE;return true;}return false;}\n'
    'uint ResultRetcode(){return code;}'
).replace(
    'static string AccountInfoString(int){return server;}',
    'static string currency="USD"; static string AccountInfoString(int f){return f==97?currency:server;}'
).replace(
    'static bool HistorySelectByPosition(ulong id){',
    'static bool historyFail=false; static bool HistorySelectByPosition(ulong id){if(historyFail)return false;'
)

EXTRA = r'''
using ENUM_ORDER_TYPE=int;
const int ACCOUNT_CURRENCY=97,SYMBOL_CURRENCY_BASE=20,SYMBOL_CURRENCY_PROFIT=21;
struct MqlTick{long time=100000;double bid=.9,ask=.91;};
static MqlTick fx;static bool fxAvailable=true;static string fxBase="USD",fxProfit="EUR";
static int SymbolsTotal(bool){return 1;} static string SymbolName(int,bool){return "FXm";}
static string SymbolInfoString(string,int f){return f==SYMBOL_CURRENCY_BASE?fxBase:fxProfit;}
static bool SymbolSelect(string,bool){return fxAvailable;}
static bool SymbolInfoTick(string,MqlTick &t){t=fx;return fxAvailable;}
static string StringFormat(const char*fmt,double v){char b[256];snprintf(b,sizeof(b),fmt,v);return b;}
struct MqlDateTime{int day_of_week=1,hour=10;};
static void TimeGMT(MqlDateTime &d){d.day_of_week=1;d.hour=10;}
static bool IsBrokerMarketOpen(){return true;}
static bool heartbeatGood=false;
static void CheckLicenseAndUpdatePlan(){g_license_verified=heartbeatGood;if(!heartbeatGood)g_controls_verified_at=0;}
static void SendBotReport(string event="",string reason=""){}
static int SymbolKind(string){return g_symbol_kind;}
static void SetupSymbolRules(){} static void SeedSwings(){}
static string TradedSwingKey(){return GvKey("TRADED");}
const int _Period=PERIOD_H1,INIT_FAILED=1,INIT_SUCCEEDED=0;
static bool EventSetTimer(int){return true;}
template<class... T> static void Alert(T...){}
static void OnTimer();
static long TimeGMT(){return now;}
static void GlobalVariableDel(string k){gv.erase(k);}
static void CheckDayReset(){} static void ProcessClosedCandle(){}
static double GetTodayClosedProfit(){return 0;}
static double GetFloatingProfit(){double v=0;for(int i=0;i<(int)positions.size();i++){
 if(positions[i].magic==InpMagic&&positions[i].symbol==_Symbol){m_position.SelectByIndex(i);v+=m_position.Profit()+swap;}}return v;}
static int CountOpenPositions(){int n=0;for(auto&p:positions)if(p.magic==InpMagic&&p.symbol==_Symbol)n++;return n;}
static int ConsecutiveLossesToday(){return 0;}
static void CloseAllPositions(string){for(int i=positions.size()-1;i>=0;i--)if(positions[i].magic==InpMagic&&positions[i].symbol==_Symbol)m_trade.PositionClose(positions[i].ticket);}
'''

CHECKS = r'''
static bool near(double a,double b){return std::abs(a-b)<1e-7;}
static void setup(int kind=1,bool buy=true){
 g_symbol_kind=kind;_Symbol=kind==0?"EURUSDm":kind==1?"XAUUSDm":"BTCUSDm";
 contract=kind==0?100000:kind==1?100:1;
 tickSize=kind==0?.00001:kind==1?.01:.1;_Point=tickSize;_Digits=kind==0?5:2;
 Pos p;p.symbol=_Symbol;p.entry=kind==0?1.08:kind==1?4000:90000;
 p.volume=kind==0?.1:kind==1?.03:.05;p.type=buy?0:1;
 p.sl=buy?p.entry-100*tickSize:p.entry+100*tickSize;
 p.tp=buy?p.entry+3000*tickSize:p.entry-3000*tickSize;
 g_target_configured=true;g_admin_halt=false;g_controls_verified_at=now;
 positions={p};deals={{1,11,9244,DEAL_ENTRY_IN,90000,_Symbol,0,-.4}};
 bid=p.entry;ask=p.entry+tickSize;closedBar=0; // ladder must work without any closed H1 candle
}
static void gain(double netUsd,double rate=1){auto&p=positions[0];double gross=netUsd*rate+.4-swap;
 double distance=gross/(p.volume*contract);
 if(p.type==0){bid=p.entry+distance;ask=bid+tickSize;}else{ask=p.entry-distance;bid=ask-tickSize;}}
static double protectedNet(){auto&p=positions[0];double gross=0;OrderCalcProfit(p.type,_Symbol,p.volume,p.entry,p.sl,gross);return gross-.4+swap;}
int main(int argc,char**argv){assert(argc==2);string rule=argv[1];setup();
 if(rule=="five_no_entry"){gain(5);double old=positions[0].sl;ManageProfitLadder();assert(near(positions[0].sl,old));assert(!gv.count(GvKey("L11F")));assert(modifies==0&&closes==0);}
 else if(rule=="ten_five"){gain(10);ManageProfitLadder();assert(near(gv.at(GvKey("L11F")),5));assert(protectedNet()>=5-1e-7&&protectedNet()<5.04);}
 else if(rule=="fifteen_ten"){gain(15.01);ManageProfitLadder();assert(near(gv.at(GvKey("L11F")),10));assert(protectedNet()>=10-1e-7&&protectedNet()<10.04);}
 else if(rule=="twenty_fifteen"){gain(20.01);ManageProfitLadder();assert(near(gv.at(GvKey("L11F")),15));assert(protectedNet()>=15-1e-7&&protectedNet()<15.04);}
 else if(rule=="twentyfive_twenty"){gain(25.01);ManageProfitLadder();assert(near(gv.at(GvKey("L11F")),20));assert(protectedNet()>=20-1e-7);}
 else if(rule=="below_ten"){gain(9.99);double old=positions[0].sl;ManageProfitLadder();assert(modifies==0&&closes==0&&near(positions[0].sl,old));assert(!gv.count(GvKey("L11F")));}
 else if(rule=="exact_thresholds"){assert(ProfitLadderFloor(4.999)==-1);assert(ProfitLadderFloor(5)==-1);assert(ProfitLadderFloor(7)==-1);assert(ProfitLadderFloor(9.999)==-1);assert(ProfitLadderFloor(10)==5);assert(ProfitLadderFloor(14.999)==5);assert(ProfitLadderFloor(15)==10);assert(ProfitLadderFloor(19.999)==10);assert(ProfitLadderFloor(20)==15);assert(ProfitLadderFloor(25)==20);assert(ProfitLadderFloor(30)==25);}
 else if(rule=="all_pairs_buy"||rule=="all_pairs_sell"){for(int k=0;k<3;k++){gv.clear();modifies=closes=0;setup(k,rule=="all_pairs_buy");double volume=positions[0].volume,tp=positions[0].tp;gain(20.01);ManageProfitLadder();assert(protectedNet()>=15-1e-7);assert(near(positions[0].volume,volume)&&near(positions[0].tp,tp));assert(modifies==1&&closes==0);}}
 else if(rule=="sell_no_entry"){setup(0,false);gain(5.01);double old=positions[0].sl;ManageProfitLadder();assert(near(positions[0].sl,old)&&modifies==0);ask=positions[0].entry;ManageProfitLadder();assert(!positions.empty()&&closes==0);}
 else if(rule=="legacy_entry_retained"){gv[GvKey("L11F")]=0;gv[GvKey("L11N")]=-.4;gv[GvKey("L11R")]=1;positions[0].sl=positions[0].entry;gain(5);ManageProfitLadder();assert(near(positions[0].sl,positions[0].entry)&&modifies==0);bid=positions[0].entry;ManageProfitLadder();assert(positions.empty()&&closes==1);}
 else if(rule=="legacy_zero_no_new_stop"){gv[GvKey("L11F")]=0;gv[GvKey("L11N")]=-.4;gv[GvKey("L11R")]=1;gain(5);double old=positions[0].sl;ManageProfitLadder();assert(near(positions[0].sl,old)&&modifies==0);}
 else if(rule=="full_lifecycle_22"){double volume=positions[0].volume,tp=positions[0].tp;for(double n:{5.,10.,15.,20.5}){now++;gain(n);ManageProfitLadder();assert(near(positions[0].volume,volume)&&near(positions[0].tp,tp));}gain(15.01);ManageProfitLadder();assert(closes==0);gain(15);ManageProfitLadder();assert(closes==1&&positions.empty());}
 else if(rule=="ratchet_restart"){gain(20.5);ManageProfitLadder();double sl=positions[0].sl;g_profit_ladder_text="restarted";gain(17);now++;ManageProfitLadder();assert(near(gv.at(GvKey("L11F")),15)&&near(positions[0].sl,sl)&&modifies==1);}
 else if(rule=="failed_modify_fallback"){failModify=true;gain(20.5);ManageProfitLadder();assert(modifies==1);failModify=false;gain(14.5);ManageProfitLadder();assert(positions.empty()&&closes==1);}
 else if(rule=="failed_modify_retry"){failModify=true;gain(10.01);ManageProfitLadder();assert(modifies==1);failModify=false;ManageProfitLadder();assert(modifies==1);now++;ManageProfitLadder();assert(modifies==2&&protectedNet()>=5-1e-7);}
 else if(rule=="failed_close_latched"){gain(20.5);ManageProfitLadder();gain(14.5);failClose=true;ManageProfitLadder();assert(closes==1&&gv.at(GvKey("L11C"))==1);gain(30);historyFail=true;fxAvailable=false;failClose=false;ManageProfitLadder();assert(closes==2&&positions.empty());}
 else if(rule=="partial_fill_retry"){gain(20.5);ManageProfitLadder();gain(14.5);fillFraction=.5;ManageProfitLadder();assert(closes==1&&near(positions[0].volume,.015));fillFraction=1;ManageProfitLadder();assert(closes==2&&positions.empty());}
 else if(rule=="stops_fallback"||rule=="freeze_fallback"){if(rule=="stops_fallback")stops=1000;else freeze=1000;gain(20.01);ManageProfitLadder();assert(modifies==0&&gv.at(GvKey("L11F"))==15);gain(14.5);ManageProfitLadder();assert(closes==1&&positions.empty());}
 else if(rule=="manual_better_stop"){gain(20.01);positions[0].sl=positions[0].entry+6;double sl=positions[0].sl;ManageProfitLadder();assert(modifies==0&&near(positions[0].sl,sl));}
 else if(rule=="isolation"){gain(20.01);positions[0].magic=9245;ManageProfitLadder();assert(gv.empty());positions[0].magic=9244;positions[0].symbol="BTCUSD";ManageProfitLadder();assert(gv.empty());positions[0].symbol=_Symbol;ManageProfitLadder();assert(gv.count(GvKey("L11F")));string original=GvKey("L11F");account++;assert(!gv.count(GvKey("L11F")));account--;server="Other";assert(!gv.count(GvKey("L11F")));server="Broker-Demo";assert(GvKey("L11F")==original);}
 else if(rule=="costs_swap"){swap=-1;gain(10.01);ManageProfitLadder();assert(protectedNet()>=5-1e-7);assert(gv.at(GvKey("L11F"))==5);}
 else if(rule=="missing_history_armed"){gain(20.01);ManageProfitLadder();historyFail=true;gain(14.5);ManageProfitLadder();assert(closes==1&&positions.empty());}
 else if(rule=="missing_history_unarmed"){historyFail=true;gain(20.01);ManageProfitLadder();assert(modifies==0&&gv.empty());}
 else if(rule=="fx_direct"){currency="EUR";assert(near(AccountUnitsPerUsd(),.9));gain(20.01,.9);ManageProfitLadder();assert(gv.at(GvKey("L11F"))==15);assert(protectedNet()/.9>=15-1e-7);}
 else if(rule=="fx_inverse"){currency="EUR";fxBase="EUR";fxProfit="USD";fx.ask=1.1;assert(near(AccountUnitsPerUsd(),1/1.1));gain(20.01,1/1.1);ManageProfitLadder();assert(gv.at(GvKey("L11F"))==15);}
 else if(rule=="fx_unavailable"){currency="EUR";fx.time=now-121;gain(20.01);ManageProfitLadder();assert(modifies==0&&gv.empty());}
 else if(rule=="fx_cached_floor"){currency="EUR";gain(20.01,.9);ManageProfitLadder();fx.time=now-121;gain(25,.9);ManageProfitLadder();assert(gv.at(GvKey("L11F"))==15);gain(14.5,.9);ManageProfitLadder();assert(positions.empty());}
 else if(rule=="calc_failure_fallback"){calcFail=true;gain(20.01);ManageProfitLadder();assert(modifies==0&&gv.at(GvKey("L11F"))==15);gain(14.5);ManageProfitLadder();assert(positions.empty());}
 else if(rule=="h1_cannot_loosen"){gain(20.01);ManageProfitLadder();double sl=positions[0].sl;closedBar=90000;candleLow=4001;candleHigh=4008;g_sl_buffer=.5;ManageCandleTrail();assert(near(positions[0].sl,sl));}
 else if(rule=="ontick_before_h1"){g_initialized=true;g_daily_target_usd=50;g_day_start_balance=2500;gain(20.5);OnTick();assert(gv.at(GvKey("L11F"))==15);gain(14.5);OnTick();assert(positions.empty());}
 else if(rule=="daily_cap_priority"){g_initialized=true;g_daily_target_usd=10;g_day_start_balance=2500;gain(11);OnTick();assert(positions.empty()&&IsDayLocked());assert(!gv.count(GvKey("L11F")));}
 else if(rule=="offline_safe_landing"||rule=="admin_safe_landing"){
  g_initialized=true;g_daily_target_usd=50;g_day_start_balance=2500;
  if(rule=="offline_safe_landing")g_controls_verified_at=0;else g_admin_halt=true;
  assert(RemoteEntriesBlocked());gain(20.5);OnTick();assert(gv.at(GvKey("L11F"))==15);gain(14.5);OnTick();assert(positions.empty());
 }else if(rule=="offline_restart_no_false_target"){
  g_initialized=true;g_target_configured=false;g_day_start_balance=2500;g_controls_verified_at=0;
  gain(11);OnTick();assert(!IsDayLocked()&&positions.size()==1&&gv.at(GvKey("L11F"))==5);
 }else if(rule=="admin_close_retry"){
  gv[GvKey("ADMIN_CLOSE")]=1;failClose=true;ManageAdminClose();assert(positions.size()==1&&RemoteEntriesBlocked());
  g_admin_halt=false;failClose=false;ManageAdminClose();assert(positions.empty()&&!gv.count(GvKey("ADMIN_CLOSE")));
 }else if(rule=="offline_attach_owned"){
  g_license_verified=false;heartbeatGood=false;g_target_configured=false;g_day_start_balance=2500;
  assert(OnInit()==INIT_SUCCEEDED&&g_initialized&&RemoteEntriesBlocked());
  gain(20.5);OnTimer();assert(gv.at(GvKey("L11F"))==15);gain(14.5);OnTimer();assert(positions.empty());
 }else if(rule=="offline_attach_flat"){
  positions.clear();g_license_verified=false;heartbeatGood=false;
  assert(OnInit()==INIT_FAILED&&!g_initialized);
 }else if(rule=="offline_attach_unrelated"){
  positions[0].magic=9245;g_license_verified=false;heartbeatGood=false;
  assert(OnInit()==INIT_FAILED&&!g_initialized&&positions.size()==1);
 }else {assert(false);}return 0;
}
'''


class ProfitLadder(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source = SOURCE.read_text()
        pure = source[source.index('//--- INTERNAL CONSTANTS'):source.index('// END PURE PREDICATES')]
        state = source[source.index('CTrade         m_trade;'):source.index('string CompactJson')]
        keys = source[source.index('string GvKey('):source.index('void CheckDayReset()')]
        keys = keys.replace('(string)InpMagic', 'std::to_string(InpMagic)').replace('%I64d', '%ld')
        locks = source[source.index('bool IsDayLocked()'):source.index('double GetTodayClosedProfit()')]
        ladder = source[source.index('double AccountUnitsPerUsd()'):source.index('// LOT SIZE:')]
        ladder = ladder.replace('(string)identifier', 'std::to_string(identifier)')
        tick = source[source.index('void OnTick()'):source.index('void OnTimer()')]
        # Mock iTime's forming-bar branch only; both management functions are actual source.
        mocks = MOCKS.replace('assert(shift==1);return closedBar;', 'return shift==0?0:closedBar;')
        cls.temp = tempfile.TemporaryDirectory()
        cpp = pathlib.Path(cls.temp.name) / 'ladder.cpp'
        remote = source[source.index('bool RemoteEntriesBlocked()'):source.index('bool IsBrokerMarketOpen()')]
        admin_close = source[source.index('void ManageAdminClose()'):source.index('//| License & Plan Target Sync')]
        timer = source[source.index('void OnTimer()'):]
        timer = timer[:timer.index('   double dayNet')] + '}\n'
        init = source[source.index('int OnInit()'):source.index('void OnDeinit(')]
        cpp.write_text(mocks + pure + state + keys + locks + EXTRA + remote + admin_close + ladder + tick + timer + init + CHECKS)
        cls.binary = pathlib.Path(cls.temp.name) / 'ladder'
        compiler = shutil.which('g++') or shutil.which('clang++')
        if not compiler:
            raise RuntimeError('Native compiler missing')
        subprocess.run([compiler, '-std=c++17', str(cpp), '-o', str(cls.binary)], check=True)

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()


def rule_test(rule):
    def check(self):
        subprocess.run([str(self.binary), rule], check=True)
    return check


for rule in ('five_no_entry', 'ten_five', 'fifteen_ten', 'twenty_fifteen', 'twentyfive_twenty',
             'below_ten', 'exact_thresholds', 'all_pairs_buy', 'all_pairs_sell', 'sell_no_entry',
             'legacy_entry_retained', 'legacy_zero_no_new_stop', 'full_lifecycle_22', 'ratchet_restart', 'failed_modify_fallback',
             'failed_modify_retry', 'failed_close_latched', 'partial_fill_retry', 'stops_fallback',
             'freeze_fallback', 'manual_better_stop', 'isolation', 'costs_swap',
             'missing_history_armed', 'missing_history_unarmed', 'fx_direct', 'fx_inverse',
             'fx_unavailable', 'fx_cached_floor', 'calc_failure_fallback', 'h1_cannot_loosen',
             'ontick_before_h1', 'daily_cap_priority', 'offline_safe_landing', 'admin_safe_landing', 'offline_restart_no_false_target', 'admin_close_retry', 'offline_attach_owned', 'offline_attach_flat', 'offline_attach_unrelated'):
    setattr(ProfitLadder, 'test_' + rule, rule_test(rule))

if __name__ == '__main__':
    unittest.main()