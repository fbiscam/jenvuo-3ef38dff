"""Execute production sizing/partial/UTC accounting against native broker I/O mocks.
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
const int DEAL_MAGIC=1,DEAL_ENTRY=2,DEAL_POSITION_ID=3,DEAL_TIME=4,DEAL_PROFIT=5,DEAL_SWAP=6,DEAL_COMMISSION=7,DEAL_FEE=8,DEAL_VOLUME=9,DEAL_SYMBOL=10;
const int DEAL_ENTRY_IN=0,DEAL_ENTRY_OUT=1,DEAL_ENTRY_OUT_BY=3;
const int SYMBOL_BID=1,SYMBOL_ASK=2,SYMBOL_VOLUME_MIN=3,SYMBOL_VOLUME_STEP=4,SYMBOL_FILLING_MODE=5,SYMBOL_TRADE_EXEMODE=6,SYMBOL_TRADE_STOPS_LEVEL=7,SYMBOL_TRADE_FREEZE_LEVEL=8;
const int SYMBOL_VOLUME_MAX=9,ACCOUNT_BALANCE=100;
static double balance=2500,maxLot=100,oneLotLoss=1000; static int profitCalculations=0;
static double AccountInfoDouble(int){return balance;}
static bool OrderCalcProfit(int,string,double,double,double,double &result){profitCalculations++;result=-oneLotLoss;return true;}
const int POSITION_TYPE_BUY=0,POSITION_TYPE_SELL=1,TRADE_ACTION_DEAL=1,ORDER_TYPE_BUY=0,ORDER_TYPE_SELL=1,SYMBOL_FILLING_FOK=1,SYMBOL_FILLING_IOC=2,ORDER_FILLING_FOK=0,ORDER_FILLING_IOC=1,ORDER_FILLING_RETURN=2,SYMBOL_TRADE_EXECUTION_MARKET=2;
const uint TRADE_RETCODE_DONE=10009,TRADE_RETCODE_DONE_PARTIAL=10010;
static string _Symbol="EURUSD"; static ulong InpMagic=9244; static int _Digits=5; static double _Point=.00001;
struct Pos{ulong id=11,ticket=111,magic=9244;string symbol="EURUSD";double volume=.28,entry=1.08619,sl=1.08487,tp=1.09019;int type=0;};
static std::vector<Pos> positions; static int selected=-1;
struct Deal{ulong ticket,id;long magic,entry,time;string symbol;double profit=0,commission=0,swap=0,fee=0,volume=0;};
static std::vector<Deal> deals; static std::vector<int> history;
static std::map<string,double> gv; static double bid=1.08689,ask=1.08691,minLot=.01,step=.01,fillFraction=1; static long now=100000,stops=0,freeze=0;
static int closes=0,modifies=0; static bool failClose=false,failModify=false;
struct CPositionInfo{
 bool SelectByIndex(int i){selected=i;return i>=0&&i<(int)positions.size();}
 bool SelectByTicket(ulong t){for(int i=0;i<(int)positions.size();i++)if(positions[i].ticket==t){selected=i;return true;}return false;}
 ulong Magic(){return positions[selected].magic;} string Symbol(){return positions[selected].symbol;}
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
static double SymbolInfoDouble(string,int f){if(f==SYMBOL_BID)return bid;if(f==SYMBOL_ASK)return ask;if(f==SYMBOL_VOLUME_MIN)return minLot;if(f==SYMBOL_VOLUME_MAX)return maxLot;return step;}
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
int main(int argc,char**argv){assert(argc==2);string rule=argv[1]; positions.push_back(Pos{});g_symbol_kind=0;
 deals.push_back({1,11,9244,DEAL_ENTRY_IN,90000,"EURUSD",0,-.4,0,0,.28});
 if(rule=="eur_threshold"){assert(near(PartialTriggerDistance(0),.0007));assert(!PartialTriggerHit(true,1.08619,1.08688,.0007));assert(PartialTriggerHit(true,1.08619,1.08689,.0007));}
 else if(rule=="gold_threshold"){assert(near(PartialTriggerDistance(1),2));assert(!PartialTriggerHit(true,4000,4001.99,2));assert(PartialTriggerHit(true,4000,4002,2));}
 else if(rule=="btc_threshold"){assert(near(PartialTriggerDistance(2),150));assert(!PartialTriggerHit(false,90000,89850.01,150));assert(PartialTriggerHit(false,90000,89850,150));}
 else if(rule=="half_then_entry"){ManagePartialProfit();assert(closes==1&&modifies==1);assert(near(positions[0].volume,.14));assert(near(positions[0].sl,1.08619));assert(near(positions[0].tp,1.09019));ManagePartialProfit();assert(closes==1&&modifies==1);}
 else if(rule=="not_before_trigger"){bid=1.08688;ManagePartialProfit();assert(closes==0&&modifies==0);assert(near(positions[0].sl,1.08487));}
 else if(rule=="sell_executable_ask"){positions[0].type=1;positions[0].sl=1.08751;ask=1.08550;bid=1.08548;ManagePartialProfit();assert(closes==0);ask=1.08549;ManagePartialProfit();assert(closes==1&&near(positions[0].sl,1.08619));}
 else if(rule=="small_lot"){positions[0].volume=.01;deals[0].volume=.01;ManagePartialProfit();assert(closes==0&&modifies==0);assert(near(PartialCloseLots(.01,.01,.01),0));}
 else if(rule=="odd_lot"){assert(near(PartialCloseLots(.03,.01,.01),.01));positions[0].volume=.03;deals[0].volume=.03;ManagePartialProfit();assert(near(positions[0].volume,.02));}
 else if(rule=="failed_partial"){failClose=true;ManagePartialProfit();assert(closes==1&&modifies==0);assert(near(positions[0].volume,.28));failClose=false;now+=3;bid=1.0865;ManagePartialProfit();assert(closes==1);bid=1.08689;ManagePartialProfit();assert(closes==2&&modifies==1);}
 else if(rule=="partial_fill"){fillFraction=.5;ManagePartialProfit();assert(closes==1&&modifies==0);assert(near(positions[0].volume,.21));now+=3;fillFraction=1;ManagePartialProfit();assert(closes==2&&modifies==1);assert(near(positions[0].volume,.14));}
 else if(rule=="restart_after_fill"){gv[GvKey("P11V")]=.28;gv[GvKey("P11A")]=1;positions[0].volume=.14;ManagePartialProfit();assert(closes==0&&modifies==1);}
 else if(rule=="entry_sl_retry"){failModify=true;ManagePartialProfit();assert(closes==1&&modifies==1);failModify=false;ManagePartialProfit();assert(closes==1&&modifies==2&&near(positions[0].sl,1.08619));}
 else if(rule=="broker_freeze"){freeze=80;ManagePartialProfit();assert(closes==1&&modifies==0);freeze=0;ManagePartialProfit();assert(closes==1&&modifies==1);}
 else if(rule=="improved_sl"){positions[0].sl=1.0863;ManagePartialProfit();assert(closes==1&&modifies==0&&near(positions[0].sl,1.0863));}
 else if(rule=="other_pair_magic"){positions[0].symbol="BTCUSD";ManagePartialProfit();assert(closes==0&&modifies==0);positions[0].symbol="EURUSD";positions[0].magic=9245;ManagePartialProfit();assert(closes==0&&modifies==0);}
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
 else if(rule=="gold_small_account"){g_symbol_kind=1;balance=500;assert(near(RiskLot(true,4000,3975),0));balance=1000;assert(near(RiskLot(true,4000,3975),.01));}
 else if(rule=="gold_low_balance"){g_symbol_kind=1;balance=299;minLot=.001;step=.001;assert(near(RiskLot(true,4000,3975),0));}
 else if(rule=="gold_broker_max"){g_symbol_kind=1;balance=100000;maxLot=.055;assert(near(RiskLot(true,4000,3975),.05));}
 else if(rule=="gold_invalid_limits"){g_symbol_kind=1;step=0;assert(near(RiskLot(true,4000,3975),0));step=.01;minLot=0;assert(near(RiskLot(true,4000,3975),0));minLot=.01;maxLot=.005;assert(near(RiskLot(true,4000,3975),0));}
 else if(rule=="other_sizing_unchanged"){for(int kind:{0,2}){g_symbol_kind=kind;assert(near(RiskLot(true,4000,3975),.03));oneLotLoss=250;assert(near(RiskLot(false,4000,4050),.15));oneLotLoss=1000;}assert(profitCalculations==4);}
 else if(rule=="gold_sizing_to_partial"){g_symbol_kind=1;_Symbol="XAUUSDm";positions[0].symbol=_Symbol;deals[0].symbol=_Symbol;positions[0].entry=4000;positions[0].sl=3975;positions[0].tp=4075;positions[0].volume=RiskLot(true,4000,3975);deals[0].volume=positions[0].volume;bid=4001.99;ask=4002.01;ManagePartialProfit();assert(closes==0&&modifies==0);bid=4002;ManagePartialProfit();assert(closes==1&&modifies==1);assert(near(positions[0].volume,.02));assert(near(positions[0].sl,4000));assert(near(positions[0].tp,4075));ManagePartialProfit();assert(closes==1&&modifies==1);}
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
        partial = s[s.index('double OriginalPositionVolume('):s.index('// LOT SIZE:')]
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


for rule in ('eur_threshold', 'gold_threshold', 'btc_threshold', 'half_then_entry',
             'not_before_trigger', 'sell_executable_ask', 'small_lot', 'odd_lot',
             'failed_partial', 'partial_fill', 'restart_after_fill', 'entry_sl_retry',
             'broker_freeze', 'improved_sl', 'other_pair_magic', 'profit_isolation',
             'partial_not_loss', 'completed_position_net', 'two_losses_isolated', 'overnight_costs', 'scoped_day_locks', 'key_length',
             'gold_2500', 'gold_5000', 'gold_wide_sl', 'gold_round_down', 'gold_small_account',
             'gold_low_balance', 'gold_broker_max', 'gold_invalid_limits', 'other_sizing_unchanged', 'gold_sizing_to_partial'):
    setattr(PartialProfit, 'test_' + rule, check_rule(rule))

if __name__ == '__main__':
    unittest.main()
