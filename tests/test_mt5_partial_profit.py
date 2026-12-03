"""Execute production full-lot H1 trailing/sizing/UTC accounting against native broker I/O mocks.
Not a MetaEditor compile, real-tick MT5 test, or trading performance validation.
"""
import pathlib
import shutil
import subprocess
import tempfile
import unittest

SOURCE = pathlib.Path(__file__).resolve().parents[1] / 'resources/mt5/Jenvu EA.mq5'
STUBS = r'''
#include <cassert>
#include <cmath>
#include <algorithm>
#include <string>
#include <vector>
#include <map>
#include <cstdarg>
#include <cstdio>
using string=std::string; using datetime=long; using ulong=unsigned long; using uint=unsigned int;
#define PERIOD_H1 16385
double MathMax(double a,double b){return std::max(a,b);}
double MathMin(double a,double b){return std::min(a,b);}
double MathAbs(double a){return std::fabs(a);}
double MathFloor(double a){return std::floor(a);}
double MathRound(double a){return std::round(a);}
const int DEAL_MAGIC=1,DEAL_ENTRY=2,DEAL_POSITION_ID=3,DEAL_TIME=4,DEAL_PROFIT=5,DEAL_SWAP=6,DEAL_COMMISSION=7,DEAL_FEE=8,DEAL_VOLUME=9,DEAL_SYMBOL=10;
const int DEAL_ENTRY_IN=0,DEAL_ENTRY_OUT=1,DEAL_ENTRY_OUT_BY=3;
const int SYMBOL_BID=1,SYMBOL_ASK=2,SYMBOL_VOLUME_MIN=3,SYMBOL_VOLUME_STEP=4,SYMBOL_FILLING_MODE=5,SYMBOL_TRADE_EXEMODE=6,SYMBOL_TRADE_STOPS_LEVEL=7,SYMBOL_TRADE_FREEZE_LEVEL=8;
const int SYMBOL_VOLUME_MAX=9,SYMBOL_TRADE_TICK_SIZE=10,ACCOUNT_BALANCE=100;
static double balance=2500,maxLot=100,oneLotLoss=1000; static int profitCalculations=0;
static double AccountInfoDouble(int){return balance;}
static bool OrderCalcProfit(int,string,double,double,double,double &result){profitCalculations++;result=-oneLotLoss;return true;}
const int POSITION_TYPE_BUY=0,POSITION_TYPE_SELL=1,TRADE_ACTION_DEAL=1,ORDER_TYPE_BUY=0,ORDER_TYPE_SELL=1,SYMBOL_FILLING_FOK=1,SYMBOL_FILLING_IOC=2,ORDER_FILLING_FOK=0,ORDER_FILLING_IOC=1,ORDER_FILLING_RETURN=2,SYMBOL_TRADE_EXECUTION_MARKET=2;
const uint TRADE_RETCODE_DONE=10009,TRADE_RETCODE_DONE_PARTIAL=10010;
static string _Symbol="EURUSD"; static ulong InpMagic=9244; static int _Digits=5; static double _Point=.00001;
struct Pos{ulong id=11,ticket=111,magic=9244;string symbol="EURUSD";double volume=.28,entry=1.08619,sl=1.08487,tp=1.09019;int type=0;long time=90000;};
static std::vector<Pos> positions; static int selected=-1;
struct Deal{ulong ticket,id;long magic,entry,time;string symbol;double profit=0,commission=0,swap=0,fee=0,volume=0;};
static std::vector<Deal> deals; static std::vector<int> history;
static std::map<string,double> gv; static double bid=1.08689,ask=1.08691,minLot=.01,step=.01,fillFraction=1; static long now=100000,stops=0,freeze=0;
static long closedBar=90000;static double candleLow=1.087,candleHigh=1.089,tickSize=.00001;
static long iTime(string,int,int shift){assert(shift==1);return closedBar;}
static double iLow(string,int,int shift){assert(shift==1);return candleLow;}
static double iHigh(string,int,int shift){assert(shift==1);return candleHigh;}
static int PeriodSeconds(int){return 3600;}
static int closes=0,modifies=0; static bool failClose=false,failModify=false;
struct CPositionInfo{
 bool SelectByIndex(int i){selected=i;return i>=0&&i<(int)positions.size();}
 bool SelectByTicket(ulong t){for(int i=0;i<(int)positions.size();i++)if(positions[i].ticket==t){selected=i;return true;}return false;}
 ulong Magic(){return positions[selected].magic;} string Symbol(){return positions[selected].symbol;}
 long Time(){return positions[selected].time;}
 long Identifier(){return positions[selected].id;} ulong Ticket(){return positions[selected].ticket;}
 int PositionType(){return positions[selected].type;} double PriceOpen(){return positions[selected].entry;}
 double Volume(){return positions[selected].volume;} double StopLoss(){return positions[selected].sl;}
 double TakeProfit(){return positions[selected].tp;} double Profit(){return 7;} double Swap(){return 0;}
};
struct CTrade{uint code=TRADE_RETCODE_DONE;
 bool PositionModify(ulong t,double sl,double tp){modifies++;if(failModify){code=10016;return false;}
 for(auto&p:positions)if(p.ticket==t){p.sl=sl;p.tp=tp;code=TRADE_RETCODE_DONE;return true;}return false;}
 uint ResultRetcode(){return code;}
};
struct MqlTradeRequest{int action=0,type=0,type_filling=0;ulong position=0,magic=0;string symbol,comment;double volume=0,price=0;int deviation=0;};
struct MqlTradeResult{uint retcode=0;string comment;};
static int PositionsTotal(){return positions.size();}
static bool HistorySelect(long from,long to){history.clear();for(int i=0;i<(int)deals.size();i++)if(deals[i].time>=from&&deals[i].time<=to)history.push_back(i);return true;}
static bool HistorySelectByPosition(ulong id){history.clear();for(int i=0;i<(int)deals.size();i++)if(deals[i].id==id)history.push_back(i);return true;}
static int HistoryDealsTotal(){return history.size();}
static ulong HistoryDealGetTicket(int i){return deals[history.at(i)].ticket;}
static Deal& deal(ulong t){for(auto&d:deals)if(d.ticket==t)return d;assert(false);return deals[0];}
static long HistoryDealGetInteger(ulong t,int f){auto&d=deal(t);if(f==DEAL_MAGIC)return d.magic;if(f==DEAL_ENTRY)return d.entry;if(f==DEAL_POSITION_ID)return d.id;return d.time;}
static double HistoryDealGetDouble(ulong t,int f){auto&d=deal(t);if(f==DEAL_PROFIT)return d.profit;if(f==DEAL_COMMISSION)return d.commission;if(f==DEAL_SWAP)return d.swap;if(f==DEAL_FEE)return d.fee;return d.volume;}
static string HistoryDealGetString(ulong t,int){return deal(t).symbol;}
static long TimeCurrent(){return now;} static long ServerTimeOfUtcDayStart(){return 86400;}
static double SymbolInfoDouble(string,int f){if(f==SYMBOL_BID)return bid;if(f==SYMBOL_ASK)return ask;if(f==SYMBOL_VOLUME_MIN)return minLot;if(f==SYMBOL_VOLUME_MAX)return maxLot;if(f==SYMBOL_TRADE_TICK_SIZE)return tickSize;return step;}
static long SymbolInfoInteger(string,int f){if(f==SYMBOL_FILLING_MODE)return SYMBOL_FILLING_FOK;if(f==SYMBOL_TRADE_STOPS_LEVEL)return stops;if(f==SYMBOL_TRADE_FREEZE_LEVEL)return freeze;return SYMBOL_TRADE_EXECUTION_MARKET;}
static bool GlobalVariableCheck(string k){return gv.count(k);}
static double GlobalVariableGet(string k){return gv.at(k);}
static void GlobalVariableSet(string k,double v){gv[k]=v;} static void GlobalVariablesFlush(){}
const int ACCOUNT_LOGIN=99,ACCOUNT_SERVER=98; static long account=123; static string server="Broker-Demo";
static long AccountInfoInteger(int){return account;} static string AccountInfoString(int){return server;}
static int StringLen(string s){return s.size();} static unsigned short StringGetCharacter(string s,int i){return s.at(i);}
static string StringFormat(const char*fmt,long login,uint hash,string what){char buf[128];snprintf(buf,sizeof(buf),fmt,login,hash,what.c_str());return buf;}
static long UtcDayStart(){return 86400;}
static double NormalizeDouble(double v,int){return v;}
template<class...Args>void Print(Args...){} template<class...Args>void PrintFormat(string,Args...){}
static bool OrderSend(MqlTradeRequest&r,MqlTradeResult&out){closes++;if(failClose){out.retcode=10019;return false;}
 for(auto&p:positions)if(p.ticket==r.position){assert(p.symbol==r.symbol&&p.magic==r.magic);assert(r.volume<p.volume);assert(r.type!=(p.type==0?ORDER_TYPE_BUY:ORDER_TYPE_SELL));
 p.volume-=r.volume*fillFraction;out.retcode=fillFraction<1?TRADE_RETCODE_DONE_PARTIAL:TRADE_RETCODE_DONE;return true;}return false;}
static void ArrayResize(std::vector<ulong>&v,int n){v.resize(n);}
'''
CHECKS = r'''
static bool near(double a,double b){return std::abs(a-b)<1e-8;}
int main(int argc,char**argv){assert(argc==2);string rule=argv[1]; positions.push_back(Pos{});g_symbol_kind=0;g_sl_buffer=.0002;
 deals.push_back({1,11,9244,DEAL_ENTRY_IN,90000,"EURUSD",0,-.4,0,0,.28});
 if(rule=="eur_threshold"){assert(near(TrailTriggerDistance(0),.0012));assert(!TrailTriggerHit(true,1.08619,1.08738,.0012));assert(TrailTriggerHit(true,1.08619,1.08739,.0012));}
 else if(rule=="gold_threshold"){assert(near(TrailTriggerDistance(1),3));assert(!TrailTriggerHit(true,4000,4002.99,3));assert(TrailTriggerHit(true,4000,4003,3));}
 else if(rule=="btc_threshold"){assert(near(TrailTriggerDistance(2),200));assert(!TrailTriggerHit(false,90000,89800.01,200));assert(TrailTriggerHit(false,90000,89800,200));}
 else if(rule=="full_lot_no_be"){bid=1.088;ManageCandleTrail();assert(closes==0&&modifies==1);assert(near(positions[0].volume,.28));assert(near(positions[0].sl,1.0868));assert(positions[0].sl>positions[0].entry);assert(near(positions[0].tp,1.09019));ManageCandleTrail();assert(modifies==1);}
 else if(rule=="not_before_trigger"){bid=1.08738;ManageCandleTrail();assert(closes==0&&modifies==0);assert(near(positions[0].sl,1.08487));}
 else if(rule=="sell_executable_ask"){positions[0].type=1;positions[0].sl=1.09;candleHigh=1.085;candleLow=1.083;ask=1.085;bid=1.08499;ManageCandleTrail();assert(modifies==0);ask=1.08499;ManageCandleTrail();assert(modifies==1&&near(positions[0].sl,1.0852));assert(positions[0].sl<positions[0].entry);}
 else if(rule=="small_lot_full"){positions[0].volume=.01;bid=1.088;ManageCandleTrail();assert(closes==0&&modifies==1);assert(near(positions[0].volume,.01));}
 else if(rule=="profit_stop_only"){bid=1.088;candleLow=positions[0].entry+.0002;ManageCandleTrail();assert(modifies==0&&near(positions[0].sl,1.08487));closedBar+=3600;candleLow=1.085;ManageCandleTrail();assert(modifies==0);}
 else if(rule=="failed_modify_retry"){bid=1.088;failModify=true;ManageCandleTrail();assert(modifies==1&&near(positions[0].sl,1.08487));failModify=false;ManageCandleTrail();assert(modifies==1);now+=3;ManageCandleTrail();assert(modifies==2&&near(positions[0].sl,1.0868));assert(closes==0);}
 else if(rule=="restart_retry"){bid=1.088;failModify=true;ManageCandleTrail();assert(gv.count(GvKey("H11A"))&&gv.count(GvKey("H11S")));failModify=false;now+=3;bid=1.087;ManageCandleTrail();assert(modifies==2&&near(positions[0].sl,1.0868));}
 else if(rule=="broker_freeze"){bid=1.088;freeze=130;ManageCandleTrail();assert(modifies==0);freeze=0;ManageCandleTrail();assert(modifies==1);}
 else if(rule=="broker_stops"){bid=1.088;stops=130;ManageCandleTrail();assert(modifies==0);stops=0;ManageCandleTrail();assert(modifies==1);}
 else if(rule=="improved_sl"){bid=1.088;positions[0].sl=1.087;ManageCandleTrail();assert(modifies==0&&near(positions[0].sl,1.087));}
 else if(rule=="other_pair_magic"){bid=1.088;positions[0].symbol="BTCUSD";ManageCandleTrail();assert(modifies==0);positions[0].symbol="EURUSD";positions[0].magic=9245;ManageCandleTrail();assert(modifies==0);}
 else if(rule=="new_candle_ratchet"){bid=1.088;ManageCandleTrail();assert(near(positions[0].sl,1.0868));now+=3600;closedBar+=3600;candleLow=1.0873;ManageCandleTrail();assert(modifies==2&&near(positions[0].sl,1.0871));now+=3600;closedBar+=3600;candleLow=1.0869;ManageCandleTrail();assert(modifies==2&&near(positions[0].sl,1.0871));}
 else if(rule=="same_candle_fixed"){bid=1.088;ManageCandleTrail();now+=5;candleLow=1.0874;ManageCandleTrail();assert(modifies==1&&near(positions[0].sl,1.0868));}
 else if(rule=="preentry_candle"){bid=1.088;positions[0].time=closedBar+3600;ManageCandleTrail();assert(modifies==0);closedBar+=3600;ManageCandleTrail();assert(modifies==1);}
 else if(rule=="missing_candle"){bid=1.088;closedBar=0;ManageCandleTrail();assert(modifies==0);closedBar=90000;candleLow=0;ManageCandleTrail();assert(modifies==0);}
 else if(rule=="tick_rounding"){assert(near(CandleTrailPrice(true,4003.13,4006,.5,.25),4002.5));assert(near(CandleTrailPrice(false,4000,4003.13,.5,.25),4003.75));assert(near(CandleTrailPrice(true,4000,4003,.5,0),0));}
 else if(rule=="retreat_before_retry"){bid=1.088;failModify=true;ManageCandleTrail();failModify=false;now+=3;bid=1.0867;ManageCandleTrail();assert(modifies==1&&closes==0);bid=1.087;ManageCandleTrail();assert(modifies==2);}
 else if(rule=="sell_ratchet"){positions[0].type=1;positions[0].sl=1.09;ask=1.083;candleLow=1.082;candleHigh=1.085;ManageCandleTrail();assert(near(positions[0].sl,1.0852));closedBar+=3600;now+=3600;candleHigh=1.0845;ManageCandleTrail();assert(near(positions[0].sl,1.0847));closedBar+=3600;now+=3600;candleHigh=1.085;ManageCandleTrail();assert(modifies==2&&near(positions[0].sl,1.0847));}
 else if(rule=="profit_isolation"){deals.push_back({2,11,9244,DEAL_ENTRY_OUT,91000,"EURUSD",7,-.2});deals.push_back({3,12,9244,DEAL_ENTRY_OUT,91001,"BTCUSD",-100});deals.push_back({4,13,9245,DEAL_ENTRY_OUT,91002,"EURUSD",-50});assert(near(GetTodayClosedProfit(),6.4));assert(near(GetFloatingProfit(),7));positions[0].symbol="BTCUSD";assert(near(GetFloatingProfit(),0));}
 else if(rule=="partial_not_loss"){deals.push_back({2,11,9244,DEAL_ENTRY_OUT,91000,"EURUSD",-.1});assert(ConsecutiveLossesToday()==0);}
 else if(rule=="completed_position_net"){positions.clear();deals.push_back({2,11,9244,DEAL_ENTRY_OUT,91000,"EURUSD",7,-.1});deals.push_back({3,11,9244,DEAL_ENTRY_OUT,92000,"EURUSD",0,-.1});assert(ConsecutiveLossesToday()==0);}
 else if(rule=="two_losses_isolated"){positions.clear();deals.push_back({2,11,9244,DEAL_ENTRY_OUT,91000,"EURUSD",-2});deals.push_back({3,12,9244,DEAL_ENTRY_OUT,92000,"EURUSD",-3});deals.push_back({4,13,9244,DEAL_ENTRY_OUT,93000,"BTCUSD",10});assert(ConsecutiveLossesToday()==2);}
 else if(rule=="overnight_costs"){positions.clear();deals[0].time=80000;deals[0].commission=-10;deals.push_back({2,11,9244,DEAL_ENTRY_OUT,91000,"EURUSD",7});assert(ConsecutiveLossesToday()==1);}
 else if(rule=="scoped_day_locks"){LockDay("target reached");assert(IsDayLocked());_Symbol="BTCUSD";assert(!IsDayLocked());_Symbol="XAUUSD";assert(!IsDayLocked());_Symbol="EURUSD";InpMagic=9245;assert(!IsDayLocked());InpMagic=9244;account=124;assert(!IsDayLocked());account=123;server="Other-Broker";assert(!IsDayLocked());server="Broker-Demo";assert(IsDayLocked());}
 else if(rule=="key_length"){account=9223372036854775807L;InpMagic=18446744073709551615UL;_Symbol="EURUSD-very-long-broker-suffix";assert(GvKey("P18446744073709551615V").size()<=63);}
 else if(rule=="gold_2500"){g_symbol_kind=1;assert(near(RiskLot(true,4000,3975),.03));assert(profitCalculations==0);}
 else if(rule=="gold_5000"){g_symbol_kind=1;balance=5000;assert(near(RiskLot(false,4000,4050),.06));}
 else if(rule=="gold_wide_sl"){g_symbol_kind=1;assert(near(RiskLot(true,4000,3995),.03));assert(near(RiskLot(true,4000,3950),.03));}
 else if(rule=="gold_round_down"){g_symbol_kind=1;balance=3750;assert(near(RiskLot(true,4000,3975),.04));}
 else if(rule=="gold_small_account"){g_symbol_kind=1;balance=100;assert(near(RiskLot(true,4000,3975),.01));balance=1000;assert(near(RiskLot(true,4000,3975),.02));}
 else if(rule=="gold_low_balance"){g_symbol_kind=1;balance=99;minLot=.001;step=.001;assert(near(RiskLot(true,4000,3975),0));}
 else if(rule=="gold_broker_max"){g_symbol_kind=1;balance=100000;maxLot=.055;assert(near(RiskLot(true,4000,3975),.05));}
 else if(rule=="gold_invalid_limits"){g_symbol_kind=1;step=0;assert(near(RiskLot(true,4000,3975),0));step=.01;minLot=0;assert(near(RiskLot(true,4000,3975),0));minLot=.01;maxLot=.005;assert(near(RiskLot(true,4000,3975),0));}
 else if(rule=="other_sizing_unchanged"){for(int kind:{0}){g_symbol_kind=kind;assert(near(RiskLot(true,4000,3975),.03));oneLotLoss=250;assert(near(RiskLot(false,4000,4050),.15));oneLotLoss=1000;}assert(profitCalculations==2);}
 else if(rule=="btc_2500"){g_symbol_kind=2;assert(near(RiskLot(true,90000,89000),.05));assert(profitCalculations==0);}
 else if(rule=="btc_5000"){g_symbol_kind=2;balance=5000;assert(near(RiskLot(false,90000,91000),.10));}
 else if(rule=="btc_wide_sl"){g_symbol_kind=2;assert(near(RiskLot(true,90000,89000),.05));assert(near(RiskLot(true,90000,85000),.05));}
 else if(rule=="btc_round_down"){g_symbol_kind=2;balance=3750;assert(near(RiskLot(true,90000,89000),.07));}
 else if(rule=="btc_broker_max"){g_symbol_kind=2;balance=100000;maxLot=.055;assert(near(RiskLot(true,90000,89000),.05));}
 else if(rule=="btc_small_account"){g_symbol_kind=2;balance=99;assert(near(RiskLot(true,90000,89000),0));balance=100;assert(near(RiskLot(true,90000,89000),.01));}
 else if(rule=="gold_sizing_to_trail"){g_symbol_kind=1;g_sl_buffer=.5;_Symbol="XAUUSDm";_Digits=2;_Point=.01;tickSize=.01;positions[0].symbol=_Symbol;positions[0].entry=4000;positions[0].sl=3975;positions[0].tp=4075;positions[0].volume=RiskLot(true,4000,3975);candleLow=4002;candleHigh=4005;bid=4002.99;ManageCandleTrail();assert(modifies==0);bid=4003;ManageCandleTrail();assert(modifies==1&&closes==0&&near(positions[0].volume,.03));assert(near(positions[0].sl,4001.5)&&near(positions[0].tp,4075));}
 else if(rule=="btc_sizing_to_trail"){g_symbol_kind=2;g_sl_buffer=20;_Symbol="BTCUSDm";_Digits=2;_Point=.01;tickSize=.1;positions[0].symbol=_Symbol;positions[0].entry=90000;positions[0].sl=89000;positions[0].tp=93000;positions[0].volume=RiskLot(true,90000,89000);candleLow=90100;candleHigh=90300;bid=90199.99;ManageCandleTrail();assert(modifies==0);bid=90200;ManageCandleTrail();assert(modifies==1&&closes==0&&near(positions[0].volume,.05));assert(near(positions[0].sl,90080)&&near(positions[0].tp,93000));}
 else {assert(false);}return 0;}
'''


class PartialProfit(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        s = SOURCE.read_text()
        pure = s[s.index('//--- INTERNAL CONSTANTS'):s.index('// END PURE PREDICATES')]
        state = s[s.index('CTrade         m_trade;'):s.index('string CompactJson')]
        accounting = s[s.index('double GetTodayClosedProfit()'):s.index('int CountOpenPositions()')]
        # Adapt MQL dynamic arrays/string casts/printf widths; predicates and control flow stay unchanged.
        accounting = accounting.replace('ulong seen[];', 'std::vector<ulong> seen;')
        keys = s[s.index('string GvKey('):s.index('void CheckDayReset()')]
        keys = keys.replace('(string)InpMagic', 'std::to_string(InpMagic)').replace('%I64d', '%ld')
        locks = s[s.index('bool IsDayLocked()'):s.index('double GetTodayClosedProfit()')]
        partial = s[s.index('void ManageCandleTrail('):s.index('// LOT SIZE:')]
        sizing = s[s.index('double RiskLot('):s.index('// NEW H1 CANDLE:')]
        cls.temp = tempfile.TemporaryDirectory()
        cpp = pathlib.Path(cls.temp.name) / 'partial.cpp'
        cpp.write_text(STUBS + pure + state + keys + locks + accounting + partial.replace("(string)identifier", "std::to_string(identifier)") + sizing + CHECKS)
        cls.binary = pathlib.Path(cls.temp.name) / 'partial'
        compiler = shutil.which('g++') or shutil.which('clang++')
        if not compiler:
            raise RuntimeError('Native compiler missing')
        subprocess.run([compiler, '-std=c++17', str(cpp), '-o', str(cls.binary)], check=True)

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()


def check_rule(rule):
    def test(self):
        subprocess.run([str(self.binary), rule], check=True)
    return test


for rule in ('eur_threshold', 'gold_threshold', 'btc_threshold', 'full_lot_no_be', 'not_before_trigger', 'sell_executable_ask', 'small_lot_full', 'profit_stop_only', 'failed_modify_retry', 'restart_retry', 'broker_freeze', 'broker_stops', 'improved_sl', 'other_pair_magic', 'new_candle_ratchet', 'same_candle_fixed', 'preentry_candle', 'missing_candle', 'tick_rounding', 'retreat_before_retry', 'sell_ratchet', 'profit_isolation', 'partial_not_loss', 'completed_position_net', 'two_losses_isolated', 'overnight_costs', 'scoped_day_locks', 'key_length', 'gold_2500', 'gold_5000', 'gold_wide_sl', 'gold_round_down', 'gold_small_account', 'gold_low_balance', 'gold_broker_max', 'gold_invalid_limits', 'other_sizing_unchanged', 'btc_2500', 'btc_5000', 'btc_wide_sl', 'btc_round_down', 'btc_broker_max', 'btc_small_account', 'gold_sizing_to_trail', 'btc_sizing_to_trail'):
    setattr(PartialProfit, 'test_' + rule, check_rule(rule))

if __name__ == '__main__':
    unittest.main()
