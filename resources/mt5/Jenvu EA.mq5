//+------------------------------------------------------------------+
//|                                                     Jenvu EA.mq5 |
//|                                  Copyright 2026, Jenvu Platform  |
//|                                           https://www.jenvu.com  |
//+------------------------------------------------------------------+
#property copyright   "Copyright 2026, Jenvu Platform"
#property link        "https://www.jenvu.com"
#property version     "8.10"
#property description "Jenvu H1 Swing & Profit-Lock Engine"

#include <Trade\Trade.mqh>
#include <Trade\PositionInfo.mqh>

//--- USER INPUTS (only 2 visible to the trader)
input group "=== Jenvu Configuration ==="
input string   MyIP              = "";        // MyIP (License & Plan Target Sync)
input ulong    InpMagic          = 9244;      // Magic Number

//--- INTERNAL CONSTANTS (Terminal 1:1 values, hidden from trader)
#define EA_VERSION               "8.10"
#define PROFIT_LADDER_START_USD   10.0
#define PROFIT_LADDER_STEP_USD    5.0
#define SWING_LEFT_BARS          7            // swing candle (bar 2) beats the 7 closed bars before it (bars 3..9)
#define SWEEP_LOOKBACK           10           // sweep takes the extreme of the 10 candles before the swing
#define SWEEP_MIN_DEPTH          0.1          // wick must poke >= 0.1 x avg range past the level
#define SWEEP_WICK_BODY_RATIO    1.5          // "Sweep strong": rejection wick >= 1.5 x body
#define SWEEP_MIN_CONFIRM_BODY   0.3          // confirming candle body >= 0.3 x avg range
#define SWEEP_MIN_CLEAR          0.1          // confirming close clears swing body edge by >= 0.1 x avg range
#define PA_PIN_WICK_BODY         2.0          // pin: rejection wick >= 2 x body and >= half the range
#define PA_DISPLACEMENT_ATR      0.3          // strong reversal: close >= 0.3 ATR past the swing candle
#define PA_CONTROL_PCT           55.0         // buyers (low) / sellers (high) control share
#define MIN_SWING_DEPTH_ATR      1.2          // leg from previous opposite swing >= 1.2 x ATR(14)
#define RISK_PCT                 1.5          // EURUSD dollar risk (% of balance); Gold/BTC use balance-scaled lots
#define GOLD_LOTS_PER_2500       0.03         // XAUUSD only: proportional balance sizing, independent of wick distance
#define BTC_LOTS_PER_2500        0.05         // BTCUSD: proportional balance sizing, independent of wick distance
#define HARD_TP_R                3.0          // broker-side emergency TP (R multiples)
#define MIN_ACCOUNT_BALANCE      100.0
#define MAX_SLIPPAGE_POINTS      30
#define DAILY_LOSS_PCT           4.5          // day-start balance; closes all + locks the day
#define MAX_CONSECUTIVE_LOSSES   2            // 2 losing trades in a row lock the day
#define NEWS_BEFORE_MINUTES      45
#define NEWS_AFTER_MINUTES       30
#define FRIDAY_FLAT_HOUR_UTC     20
#define BARS_NEEDED              64

//--- Fixed-size candle window (series order: 0 = forming, 1 = last closed, 2 = swing candle)
struct JBars
{
   double o[BARS_NEEDED];
   double h[BARS_NEEDED];
   double l[BARS_NEEDED];
   double c[BARS_NEEDED];
   long   t[BARS_NEEDED]; // broker candle open time: stable identity, never the bar index
   int    n;
};

//===================================================================
// PURE PREDICATES (also compiled natively by tests/test_mt5_h1_engine.py)
//===================================================================
bool IsAllowedChartTimeframe(int timeframe)
{
   return timeframe == PERIOD_H1;
}

bool IsReportDue(long now, long lastAttempt)
{
   return lastAttempt == 0 || now - lastAttempt >= 60;
}

bool LicenseAttemptDue(long now, long lastAttempt, bool force)
{
   return force || lastAttempt == 0 || now - lastAttempt >= 60;
}

bool RetryLicenseRequest(int status, bool serverError, bool permissionBlocked)
{
   return !permissionBlocked && (status == -1 || status == 429 || status >= 500 || (status == 200 && serverError));
}

bool CanUseCachedLicense(long now, long lastVerified, bool retryableFailure)
{
   return retryableFailure && lastVerified > 0 && now >= lastVerified && now - lastVerified < 86400;
}

// Fri >= 20:00 UTC, Saturday, Sunday before 22:00 UTC: no new entries, positions flat.
bool IsWeekendBlock(int dayOfWeek, int hourUtc)
{
   return (dayOfWeek == 5 && hourUtc >= FRIDAY_FLAT_HOUR_UTC) || dayOfWeek == 6 || (dayOfWeek == 0 && hourUtc < 22);
}

bool WeekendBlockedFor(int kind, bool btcWeekends, int dayOfWeek, int hourUtc)
{
   return !(kind == 2 && btcWeekends) && IsWeekendBlock(dayOfWeek, hourUtc);
}

bool IsKnownPlan(string plan)
{
   return plan == "free" || plan == "pro" || plan == "elite" || plan == "ultra" || plan == "premium" || plan == "vip";
}

bool ValidPlanTarget(string plan, double pct)
{
   return IsKnownPlan(plan) && (plan == "free" ? pct == 0.0 : pct >= 0.1 && pct <= 2.0);
}

double PlanAccountCapacity(string plan)
{
   if(plan == "pro") return 10000.0;
   if(plan == "elite") return 25000.0;
   if(plan == "ultra") return 50000.0;
   if(plan == "premium") return 100000.0;
   if(plan == "vip") return 400000.0;
   return 0.0; // Free has no funded-tier capacity rule.
}

bool AccountCapacityAllows(double balance, double capacity)
{
   return capacity <= 0.0 || (balance > 0.0 && balance <= capacity);
}

// Same priority drives the colored HUD; code 0/1 alone are ACTIVE.
int BotStatusCode(bool locked, bool licensed, bool weekend, bool brokerOpen,
                  bool capacityOk, bool news, bool tradingAllowed, bool inTrade)
{
   if(locked) return 2;
   if(!licensed) return 3;
   if(weekend) return 4;
   if(!brokerOpen) return 5;
   if(!capacityOk) return 6;
   if(news) return 7;
   if(!tradingAllowed) return 8;
   return inTrade ? 1 : 0;
}

bool BrokerSessionContains(int day, int seconds, int sessionDay, int from, int until)
{
   if(from == until) return day == sessionDay;
   if(from < until) return day == sessionDay && seconds >= from && seconds < until;
   return (day == sessionDay && seconds >= from) || (day == (sessionDay + 1) % 7 && seconds < until);
}

bool DailyLossHit(double dayNet, double dayStartBalance, double lossPct = DAILY_LOSS_PCT)
{
   return dayStartBalance > 0.0 && dayNet <= -(dayStartBalance * lossPct / 100.0);
}

// ATR(14) of bar i and the 13 bars before it (true range).
double JAtr(const JBars &b, int i)
{
   double sum = 0.0;
   int cnt = 0;
   for(int k = i; k < i + 14 && k + 1 < b.n; k++)
   {
      double pc = b.c[k + 1];
      double tr = MathMax(b.h[k] - b.l[k], MathMax(MathAbs(b.h[k] - pc), MathAbs(b.l[k] - pc)));
      sum += tr;
      cnt++;
   }
   return cnt > 0 ? sum / cnt : 0.0;
}

// Candle-1 swing confirmation is for entry detection only, never a bare-label exit.
// Index 2 beats 3..9; index 3 beats 4..10 (its first reaction is index 2).
int DetectSwingAt(const JBars &b, int swingBar)
{
   if((swingBar != 2 && swingBar != 3) || b.n < swingBar + SWING_LEFT_BARS + 1) return 0;
   int first = swingBar - 1;
   bool isHigh = b.h[first] < b.h[swingBar] && b.c[first] < b.c[swingBar];
   bool isLow  = b.l[first] > b.l[swingBar] && b.c[first] > b.c[swingBar];
   for(int k = swingBar + 1; k <= swingBar + SWING_LEFT_BARS; k++)
   {
      if(b.h[k] > b.h[swingBar]) isHigh = false;
      if(b.l[k] < b.l[swingBar]) isLow = false;
   }
   if(isHigh && !isLow) return 1;
   if(isLow && !isHigh) return -1;
   return 0;
}

int DetectSwing(const JBars &b) { return DetectSwingAt(b, 2); }

// Every reaction candle must preserve the original wick. Forming candle is never read.
bool ReactionWickIntact(const JBars &b, bool high, int swingBar)
{
   if((swingBar != 2 && swingBar != 3) || b.n <= swingBar) return false;
   for(int k = 1; k < swingBar; k++)
      if(high ? b.h[k] >= b.h[swingBar] : b.l[k] <= b.l[swingBar]) return false;
   return true;
}

bool CanTradeSwing(long swingTime, long lastTradedTime)
{
   return swingTime > 0 && swingTime > lastTradedTime;
}

// Only Candle 2 of a previously observed, untraded, no-confluence swing can retry.
bool DelayedSwingEligible(const JBars &b, int swing, long pendingTime, long lastTradedTime)
{
   if(b.n <= 3 || swing == 0 || pendingTime != b.t[3]) return false;
   return CanTradeSwing(b.t[3], lastTradedTime) && DetectSwingAt(b, 3) == swing &&
          ReactionWickIntact(b, swing == 1, 3);
}

// Fresh-swing sweep on the swing candle (bar 2) with bar 1 as the move candle.
// 0 = no sweep, 1 = Sweep confirmed, 2 = Sweep strong.
int SweepVerdict(const JBars &b, bool high, int swingBar = 2)
{
   if((swingBar != 2 && swingBar != 3) || b.n < swingBar + 1 + SWEEP_LOOKBACK) return 0;
   if(!ReactionWickIntact(b, high, swingBar)) return 0;
   double level = high ? -1e100 : 1e100;
   double avgRange = 0.0;
   for(int k = swingBar + 1; k < swingBar + 1 + SWEEP_LOOKBACK; k++)
   {
      level = high ? MathMax(level, b.h[k]) : MathMin(level, b.l[k]);
      avgRange += b.h[k] - b.l[k];
   }
   avgRange /= SWEEP_LOOKBACK;
   bool took = high ? b.h[swingBar] > level : b.l[swingBar] < level;
   if(!took) return 0;
   double depth = high ? b.h[swingBar] - level : level - b.l[swingBar];
   if(depth < avgRange * SWEEP_MIN_DEPTH) return 0;

   double body = MathAbs(b.c[swingBar] - b.o[swingBar]);
   double rejWick = high ? b.h[swingBar] - MathMax(b.o[swingBar], b.c[swingBar]) : MathMin(b.o[swingBar], b.c[swingBar]) - b.l[swingBar];
   bool strongWick = rejWick >= MathMax(body, avgRange * 0.05) * SWEEP_WICK_BODY_RATIO;
   bool swingInside = high ? b.c[swingBar] < level : b.c[swingBar] > level;
   // Reclaim must exist by the first reaction; any later re-acceptance cancels it.
   for(int k = swingBar - 1; k >= 1; k--)
      if(high ? b.c[k] >= level : b.c[k] <= level) return 0;

   double bodyEdge = high ? MathMin(b.o[swingBar], b.c[swingBar]) : MathMax(b.o[swingBar], b.c[swingBar]);
   double clear = high ? bodyEdge - b.c[1] : b.c[1] - bodyEdge;
   bool displaced = MathAbs(b.c[1] - b.o[1]) >= avgRange * SWEEP_MIN_CONFIRM_BODY;
   if(clear < avgRange * SWEEP_MIN_CLEAR || !displaced) return 0;
   return (swingInside && strongWick) ? 2 : 1;
}

// Price action at the swing candle (bar 2) with reaction candle bar 1.
// 0 = none, 1 = Pin rejection, 2 = Engulfing, 3 = Strong reversal. Needs reversal-side control.
int PriceActionVerdict(const JBars &b, bool high, int swingBar = 2)
{
   if((swingBar != 2 && swingBar != 3) || b.n < swingBar + 16) return 0;
   if(!ReactionWickIntact(b, high, swingBar)) return 0;
   double atr = JAtr(b, swingBar);
   double range = b.h[swingBar] - b.l[swingBar];
   double body = MathAbs(b.c[swingBar] - b.o[swingBar]);
   double rejWick = high ? b.h[swingBar] - MathMax(b.o[swingBar], b.c[swingBar]) : MathMin(b.o[swingBar], b.c[swingBar]) - b.l[swingBar];

   // OHLC close-position control proxy, NOT centralized volume/order flow.
   double buy = 0.0, total = 0.0;
   for(int k = 1; k <= swingBar; k++)
   {
      double r = b.h[k] - b.l[k];
      if(r <= 0.0) continue;
      buy += b.c[k] - b.l[k];
      total += r;
   }
   if(total <= 0.0) return 0;
   double buyersPct = buy / total * 100.0;
   bool control = high ? buyersPct <= 100.0 - PA_CONTROL_PCT : buyersPct >= PA_CONTROL_PCT;
   if(!control) return 0;
   if(high ? b.c[1] >= b.c[swingBar] : b.c[1] <= b.c[swingBar]) return 0;

   // Do not reuse an old pin as fresh Candle-2 confirmation.
   if(swingBar == 2 && range > 0.0 && rejWick >= PA_PIN_WICK_BODY * body && rejWick >= 0.5 * range) return 1;

   // Candle 2 engulfs the pause candle; Candle 1 engulfs the swing candle.
   int previous = 2;
   double previousBody = MathAbs(b.c[previous] - b.o[previous]);
   double nBody = MathAbs(b.c[1] - b.o[1]);
   bool engulf = high
      ? (b.c[1] < b.o[1] && b.c[1] < MathMin(b.o[previous], b.c[previous]) && b.o[1] >= MathMax(b.o[previous], b.c[previous]) - 0.1 * atr && nBody >= previousBody)
      : (b.c[1] > b.o[1] && b.c[1] > MathMax(b.o[previous], b.c[previous]) && b.o[1] <= MathMin(b.o[previous], b.c[previous]) + 0.1 * atr && nBody >= previousBody);
   if(engulf) return 2;
   if(high ? b.c[1] < b.l[swingBar] - PA_DISPLACEMENT_ATR * atr : b.c[1] > b.h[swingBar] + PA_DISPLACEMENT_ATR * atr) return 3;
   return 0;
}

bool SwingDeepEnough(double depth, double atr)
{
   return atr > 0.0 && depth >= atr * MIN_SWING_DEPTH_ATR;
}

// SL behind the swing wick plus buffer, never closer than the symbol minimum distance.
double StopPrice(bool buy, double extreme, double entry, double buffer, double minDist)
{
   double sl = buy ? extreme - buffer : extreme + buffer;
   if(buy && entry - sl < minDist) sl = entry - minDist;
   if(!buy && sl - entry < minDist) sl = entry + minDist;
   return sl;
}

// Activation distances are price moves, not account profit or interchangeable pips.
double TrailTriggerDistance(int kind)
{
   if(kind == 0) return 0.0012; // EURUSD: 12 pips
   if(kind == 1) return 3.0;    // Gold: $3 price move
   if(kind == 2) return 200.0;  // BTC: $200 price move
   return 0.0;
}

bool TrailTriggerHit(bool buy, double entry, double quote, double distance)
{
   return distance > 0.0 && (buy ? quote - entry : entry - quote) >= distance - 1e-10;
}

// Round away from the candle wick to the broker's actual trade tick grid.
double CandleTrailPrice(bool buy, double low, double high, double buffer, double tickSize)
{
   if(tickSize <= 0.0 || buffer < 0.0 || low <= 0.0 || high < low) return 0.0;
   double raw = buy ? low - buffer : high + buffer;
   return buy ? MathFloor((raw + tickSize * 1e-8) / tickSize) * tickSize
              : -MathFloor((-raw + tickSize * 1e-8) / tickSize) * tickSize;
}

bool CanImproveTrail(bool buy, double entry, double currentSL, double candidate, double tickSize)
{
   if(candidate <= 0.0 || tickSize <= 0.0) return false;
   // New H1 and dollar-ladder stops must remain strictly on the profit side.
   if(buy ? candidate <= entry + tickSize * 0.1 : candidate >= entry - tickSize * 0.1) return false;
   return currentSL <= 0.0 || (buy ? candidate > currentSL + tickSize * 0.1
                                  : candidate < currentSL - tickSize * 0.1);
}

bool CanSubmitTrail(bool buy, double currentSL, double candidate, double quote, double clearance)
{
   if(quote <= 0.0 || clearance < 0.0) return false;
   if((buy ? quote - candidate : candidate - quote) <= clearance) return false;
   // Brokers can freeze modification of an existing stop too.
   return currentSL <= 0.0 || (buy ? quote - currentSL : currentSL - quote) > clearance;
}

// Full-lot protection, not a partial booking. Thresholds use observed net USD.
double ProfitLadderFloor(double netUsd)
{
   if(netUsd < PROFIT_LADDER_START_USD) return -1.0; // no entry/breakeven milestone
   // +$10 -> $5, +$15 -> $10, +$20 -> $15, then every +$5 adds $5
   return MathFloor(netUsd / PROFIT_LADDER_STEP_USD + 1e-9) * PROFIT_LADDER_STEP_USD - PROFIT_LADDER_STEP_USD;
}

bool ProfitFloorHit(double netUsd, double floorUsd)
{
   return floorUsd > 0.0 && netUsd <= floorUsd;
}

bool EntryStopHit(bool buy, double entry, double quote)
{
   return entry > 0.0 && quote > 0.0 && (buy ? quote <= entry : quote >= entry);
}

bool OwnedDeal(long magic, string symbol, long expectedMagic, string expectedSymbol)
{
   return magic == expectedMagic && symbol == expectedSymbol;
}

// Plan daily target: fixed USD per $2,500 (Free/Pro $5, Elite $10, Ultra $20);
// accounts above $2,500 scale proportionally, smaller accounts keep the base amount.
double DailyTargetUsd(double baseUsd, double dayStartBalance)
{
   if(baseUsd <= 0.0) baseUsd = 5.0;
   double scale = dayStartBalance > 2500.0 ? dayStartBalance / 2500.0 : 1.0;
   return MathFloor(baseUsd * scale * 100.0 + 0.5) / 100.0;
}

double PercentageTargetUsd(double pct, double dayStartBalance)
{
   return pct > 0.0 ? MathFloor(MathMax(0.0, dayStartBalance) * pct + 0.5) / 100.0 : DailyTargetUsd(5.0, dayStartBalance);
}

// Balance tiers for Gold/BTC lots; above $2,500 scales from the top tier.
double TierLots(int kind, double balance)
{
   bool gold = kind == 1;
   if(balance < 500.0)  return 0.01;
   if(balance < 1500.0) return gold ? 0.02 : 0.03;
   if(balance <= 2500.0) return gold ? GOLD_LOTS_PER_2500 : BTC_LOTS_PER_2500;
   return (balance / 2500.0) * (gold ? GOLD_LOTS_PER_2500 : BTC_LOTS_PER_2500);
}
// END PURE PREDICATES

//===================================================================
// STATE
//===================================================================
CTrade         m_trade;
CPositionInfo  m_position;

int            g_symbol_kind         = -1;   // 0 EURUSD, 1 XAUUSD, 2 BTCUSD
double         g_sl_buffer           = 0.0;  // price distance behind the wick
double         g_min_sl              = 0.0;  // minimum SL distance (price)
double         g_max_sl              = 0.0;  // hard SL distance cap: wider wicks are clamped to this distance (trade still taken)
double         g_pip                 = 0.0;
datetime       g_last_bar_time       = 0;
datetime       g_last_traded_swing_time = 0;
datetime       g_pending_swing_time = 0;
int            g_pending_swing = 0;
double         g_pending_depth = 0.0;
string         g_pending_label = "";
double         g_last_swing_high     = 0.0;
double         g_last_swing_low      = 0.0;
string         g_last_swing_text     = "Waiting for first H1 swing";
string         g_last_signal_text    = "-";
double         g_day_start_balance   = 0.0;
string         g_hud_day_status      = "Initializing";
string         g_license_plan        = "Checking...";
double         g_daily_target_usd    = 5.0;
double         g_plan_capacity       = 0.0;
double         g_daily_target_pct    = 0.0;    // paid percentage; 0 keeps Free's existing dollar rule
double         g_risk_pct            = RISK_PCT;
double         g_loss_pct            = DAILY_LOSS_PCT;
bool           g_btc_weekends        = true;
bool           g_license_verified    = false;
bool           g_license_pending     = false;
string         g_registered_ip       = "";
datetime       g_last_license_check  = 0;
datetime       g_last_license_attempt = 0;
datetime       g_last_report_attempt = 0;
bool           g_initialized         = false;
bool           g_report_started      = false;
bool           g_target_hit          = false;
bool           g_target_configured   = false;
string         g_profit_ladder_text  = "Waiting for +$10 net / +$5 floor";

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

bool HasJsonBool(string json, string key)
{
   if(JsonTrue(json, key)) return true;
   string token = "\"" + key + "\":false";
   int at = StringFind(json, token);
   if(at < 0) return false;
   string d = StringSubstr(json, at + StringLen(token), 1);
   return d == "," || d == "}";
}

// v8.09 syncs entitlements only; remote commands/news feeds cannot freeze the engine.
bool ApplyPlanTarget(string response)
{
   double pct = JsonNumber(response, "daily_target_pct");
   string plan = JsonText(response, "plan");
   if(!ValidPlanTarget(plan, pct)) return false;
   g_plan_capacity = PlanAccountCapacity(plan);
   g_daily_target_pct = pct;
   g_daily_target_usd = PercentageTargetUsd(pct, g_day_start_balance);
   g_target_configured = true;
   return true;
}

bool IsBrokerMarketOpen()
{
   if(SymbolInfoInteger(_Symbol, SYMBOL_TRADE_MODE) != SYMBOL_TRADE_MODE_FULL) return false;
   MqlTick tick;
   if(!SymbolInfoTick(_Symbol, tick) || tick.bid <= 0 || tick.ask <= 0 || TimeTradeServer() - tick.time > 120) return false;
   MqlDateTime broker; TimeToStruct(TimeTradeServer(), broker);
   int seconds = broker.hour * 3600 + broker.min * 60 + broker.sec;
   for(int offset = 0; offset <= 1; offset++)
   {
      int day = (broker.day_of_week + 7 - offset) % 7;
      for(uint index = 0; index < 16; index++)
      {
         datetime from, until;
         if(!SymbolInfoSessionTrade(_Symbol, (ENUM_DAY_OF_WEEK)day, index, from, until)) break;
         if(BrokerSessionContains(broker.day_of_week, seconds, day, (int)(from % 86400), (int)(until % 86400))) return true;
      }
   }
   return false;
}

//+------------------------------------------------------------------+
//| License & Plan Target Sync (Server WebRequest + Secure Cache)    |
//+------------------------------------------------------------------+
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
      if((plan == "free" && pct != 0.0) || (plan != "free" && pct < 0.1) || !ApplyPlanTarget(response))
      {
         g_license_verified = false;
         g_license_plan = "Plan target missing/invalid";
         return;
      }
      g_license_verified = true;
      g_last_license_check = now;
      g_license_plan = plan == "free" ? "Free ($5 base)" : StringFormat("%s (%.2f%% daily cap)", plan, g_daily_target_pct);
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

// Live account telemetry: validated license + caller IP authorize every report.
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
            LockDay("Server daily risk stop");
            CloseAllPositions("Server daily risk stop");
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

//===================================================================
// SYMBOL SETUP (3 pairs only)
//===================================================================
int SymbolKind(string sym)
{
   string s = sym;
   StringToUpper(s);
   if(StringFind(s, "EURUSD") >= 0) return 0;
   if(StringFind(s, "XAUUSD") >= 0 || StringFind(s, "GOLD") >= 0) return 1;
   if(StringFind(s, "BTCUSD") >= 0) return 2;
   return -1;
}

void SetupSymbolRules()
{
   if(g_symbol_kind == 0) { g_pip = 0.0001; g_sl_buffer = 0.0002; g_min_sl = 0.0008; g_max_sl = 0.0018; }
   if(g_symbol_kind == 1) { g_pip = 0.10;   g_sl_buffer = 0.50;   g_min_sl = 2.50;   g_max_sl = 6.50;   }
   if(g_symbol_kind == 2) { g_pip = 1.0;    g_sl_buffer = 20.0;   g_min_sl = 150.0;  g_max_sl = 350.0;  }
}

string SwingName(int swing, double price)
{
   bool high = swing == 1;
   string label;
   if(high) label = (g_last_swing_high > 0.0 && price > g_last_swing_high) ? "HH" : "LH";
   else     label = (g_last_swing_low  > 0.0 && price < g_last_swing_low)  ? "LL" : "HL";
   return label;
}

bool LoadBars(int shift, JBars &b)
{
   MqlRates r[];
   ArraySetAsSeries(r, true);
   int got = CopyRates(_Symbol, PERIOD_H1, shift, BARS_NEEDED, r);
   if(got < 20) { b.n = 0; return false; }
   b.n = got;
   for(int i = 0; i < got; i++) { b.o[i] = r[i].open; b.h[i] = r[i].high; b.l[i] = r[i].low; b.c[i] = r[i].close; b.t[i] = (long)r[i].time; }
   return true;
}

// Rebuild the last swing high/low from history so HH/LH/LL/HL and depth checks work right after attach.
void SeedSwings()
{
   JBars b;
   for(int shift = 300; shift >= 1; shift--)
   {
      if(!LoadBars(shift, b)) continue;
      int sw = DetectSwing(b);
      if(sw == 1) g_last_swing_high = b.h[2];
      if(sw == -1) g_last_swing_low = b.l[2];
   }
}

//===================================================================
// NEWS (MT5 calendar; USD for every pair, EUR also for EURUSD)
//===================================================================
bool HighImpactNews(string currency, datetime from, datetime to)
{
   MqlCalendarValue values[];
   int count = CalendarValueHistory(values, from, to, NULL, currency);
   for(int i = 0; i < count; i++)
   {
      MqlCalendarEvent ev;
      if(CalendarEventById(values[i].event_id, ev) && ev.importance == CALENDAR_IMPORTANCE_HIGH) return true;
   }
   return false;
}

bool IsNewsBlackoutTime()
{
   // Use only the terminal calendar, as before v8.08. Missing external feeds are not entry locks.
   datetime now = TimeTradeServer();
   datetime from = now - NEWS_AFTER_MINUTES * 60;
   datetime to   = now + NEWS_BEFORE_MINUTES * 60;
   if(HighImpactNews("USD", from, to)) return true;
   if(g_symbol_kind == 0 && HighImpactNews("EUR", from, to)) return true;
   return false;
}

//===================================================================
// DAY ACCOUNTING (UTC day, isolated account + symbol + magic)
//===================================================================
datetime UtcDayStart()
{
   MqlDateTime dt; TimeGMT(dt);
   dt.hour = 0; dt.min = 0; dt.sec = 0;
   return StructToTime(dt);
}

datetime ServerTimeOfUtcDayStart()
{
   return UtcDayStart() + (TimeCurrent() - TimeGMT());
}

string GvKey(string what)
{
   // Short symbol/server/magic hash keeps MT5 names under its 63-character limit.
   string scope = AccountInfoString(ACCOUNT_SERVER) + ":" + _Symbol + ":" + (string)InpMagic;
   uint hash = 2166136261;
   for(int i = 0; i < StringLen(scope); i++) hash = (hash ^ StringGetCharacter(scope, i)) * 16777619;
   return StringFormat("JV_%I64d_%u_%s", AccountInfoInteger(ACCOUNT_LOGIN), hash, what);
}

void CheckDayReset()
{
   double today = (double)UtcDayStart();
   string dayKey = GvKey("DAY");
   string balKey = GvKey("DAYBAL");
   if(!GlobalVariableCheck(dayKey) || GlobalVariableGet(dayKey) != today)
   {
      GlobalVariableSet(dayKey, today);
      GlobalVariableSet(balKey, AccountInfoDouble(ACCOUNT_BALANCE));
   }
   g_day_start_balance = GlobalVariableGet(balKey);
   if(g_day_start_balance <= 0.0) g_day_start_balance = AccountInfoDouble(ACCOUNT_BALANCE);
   g_daily_target_usd = PercentageTargetUsd(g_daily_target_pct, g_day_start_balance);
   if(!IsDayLocked()) g_target_hit = false;
}

bool IsDayLocked()
{
   string k = GvKey("LOCK");
   return GlobalVariableCheck(k) && GlobalVariableGet(k) == (double)UtcDayStart();
}

void LockDay(string why)
{
   GlobalVariableSet(GvKey("LOCK"), (double)UtcDayStart());   // persist BEFORE closing
   g_hud_day_status = why;
}

double GetTodayClosedProfit()
{
   HistorySelect(ServerTimeOfUtcDayStart(), TimeCurrent() + 60);
   double profit = 0.0;
   for(int i = 0; i < HistoryDealsTotal(); i++)
   {
      ulong t = HistoryDealGetTicket(i);
      if(t == 0 || !OwnedDeal(HistoryDealGetInteger(t, DEAL_MAGIC), HistoryDealGetString(t, DEAL_SYMBOL), (long)InpMagic, _Symbol)) continue;
      // Include opening commissions, exit costs, swaps and realized partial profit.
      profit += HistoryDealGetDouble(t, DEAL_PROFIT) + HistoryDealGetDouble(t, DEAL_SWAP) +
                HistoryDealGetDouble(t, DEAL_COMMISSION) + HistoryDealGetDouble(t, DEAL_FEE);
   }
   return profit;
}

bool PositionIdentifierOpen(ulong identifier)
{
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(m_position.SelectByIndex(i) && (ulong)m_position.Identifier() == identifier) return true;
   return false;
}

// Count fully closed trades, not each partial fill/close. Sum the complete position lifetime.
int ConsecutiveLossesToday()
{
   if(!HistorySelect(0, TimeCurrent() + 60)) return 0;
   ulong seen[];
   int seenCount = 0, losses = 0;
   datetime dayStart = ServerTimeOfUtcDayStart();
   for(int i = HistoryDealsTotal() - 1; i >= 0; i--)
   {
      ulong t = HistoryDealGetTicket(i);
      if(t == 0 || !OwnedDeal(HistoryDealGetInteger(t, DEAL_MAGIC), HistoryDealGetString(t, DEAL_SYMBOL), (long)InpMagic, _Symbol)) continue;
      long entry = HistoryDealGetInteger(t, DEAL_ENTRY);
      if(entry != DEAL_ENTRY_OUT && entry != DEAL_ENTRY_OUT_BY) continue;
      if(HistoryDealGetInteger(t, DEAL_TIME) < dayStart) break;
      ulong identifier = (ulong)HistoryDealGetInteger(t, DEAL_POSITION_ID);
      bool duplicate = false;
      for(int k = 0; k < seenCount; k++) if(seen[k] == identifier) duplicate = true;
      if(duplicate || PositionIdentifierOpen(identifier)) continue;
      ArrayResize(seen, seenCount + 1); seen[seenCount++] = identifier;
      double net = 0.0;
      for(int k = 0; k < HistoryDealsTotal(); k++)
      {
         ulong d = HistoryDealGetTicket(k);
         if((ulong)HistoryDealGetInteger(d, DEAL_POSITION_ID) != identifier ||
            !OwnedDeal(HistoryDealGetInteger(d, DEAL_MAGIC), HistoryDealGetString(d, DEAL_SYMBOL), (long)InpMagic, _Symbol)) continue;
         net += HistoryDealGetDouble(d, DEAL_PROFIT) + HistoryDealGetDouble(d, DEAL_SWAP) +
                HistoryDealGetDouble(d, DEAL_COMMISSION) + HistoryDealGetDouble(d, DEAL_FEE);
      }
      if(net < 0.0) losses++; else break;
      if(losses >= MAX_CONSECUTIVE_LOSSES) break;
   }
   return losses;
}

double GetFloatingProfit()
{
   double f = 0.0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(m_position.SelectByIndex(i) && m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol)
         f += m_position.Profit() + m_position.Swap();
   return f;
}

int CountOpenPositions()
{
   int n = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(m_position.SelectByIndex(i) && m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol) n++;
   return n;
}

// 1 = BUY open, -1 = SELL open, 0 = flat (this chart's symbol only).
int OpenDirection()
{
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(m_position.SelectByIndex(i) && m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol)
         return m_position.PositionType() == POSITION_TYPE_BUY ? 1 : -1;
   return 0;
}

// Closes this chart's positions; retries on every tick until none are left.
void CloseAllPositions(string reason)
{
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(m_position.SelectByIndex(i) && m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol)
         if(!m_trade.PositionClose(m_position.Ticket()))
            PrintFormat("Jenvu close retry needed (%s): %d", reason, m_trade.ResultRetcode());
   Print("Jenvu close: ", reason);
}

//===================================================================
// DOLLAR LADDER: +$5 entry SL, durable net floors and full-close fallback; no partial
//===================================================================
// OrderCalcProfit and position P&L use the account deposit currency, not always USD.
// Use only a fresh broker FX quote; never treat EUR/GBP/etc as dollars.
double AccountUnitsPerUsd()
{
   string currency = AccountInfoString(ACCOUNT_CURRENCY);
   if(currency == "USD") return 1.0;
   for(int i = 0; i < SymbolsTotal(false); i++)
   {
      string symbol = SymbolName(i, false);
      string base = SymbolInfoString(symbol, SYMBOL_CURRENCY_BASE);
      string profit = SymbolInfoString(symbol, SYMBOL_CURRENCY_PROFIT);
      bool direct = base == "USD" && profit == currency;
      bool inverse = base == currency && profit == "USD";
      if(!direct && !inverse) continue;
      if(!SymbolSelect(symbol, true)) continue;
      MqlTick tick;
      if(!SymbolInfoTick(symbol, tick) || tick.time <= 0 || TimeCurrent() < tick.time || TimeCurrent() - tick.time > 120) continue;
      if(direct && tick.bid > 0.0) return tick.bid;
      if(inverse && tick.ask > 0.0) return 1.0 / tick.ask;
   }
   return 0.0;
}

// Include already booked position-lifetime charges/profit and current swap once.
// Unknown future closing commission/slippage cannot be guaranteed or pre-booked.
bool PositionBookedNet(ulong identifier, double &booked)
{
   booked = 0.0;
   if(!HistorySelectByPosition(identifier)) return false;
   for(int i = 0; i < HistoryDealsTotal(); i++)
   {
      ulong deal = HistoryDealGetTicket(i);
      if(deal == 0 || (ulong)HistoryDealGetInteger(deal, DEAL_POSITION_ID) != identifier ||
         !OwnedDeal(HistoryDealGetInteger(deal, DEAL_MAGIC), HistoryDealGetString(deal, DEAL_SYMBOL), (long)InpMagic, _Symbol)) continue;
      booked += HistoryDealGetDouble(deal, DEAL_PROFIT) + HistoryDealGetDouble(deal, DEAL_SWAP) +
                HistoryDealGetDouble(deal, DEAL_COMMISSION) + HistoryDealGetDouble(deal, DEAL_FEE);
   }
   return true;
}

// Invert the broker's actual contract calculation, then round toward more protection.
double ProfitFloorStop(bool buy, double entry, double quote, double volume, double grossTarget, double tickSize)
{
   if(entry <= 0.0 || quote <= 0.0 || volume <= 0.0 || grossTarget <= 0.0 || tickSize <= 0.0 ||
      (buy ? quote <= entry : quote >= entry)) return 0.0;
   int orderType = buy ? ORDER_TYPE_BUY : ORDER_TYPE_SELL;
   double available = 0.0;
   if(!OrderCalcProfit((ENUM_ORDER_TYPE)orderType, _Symbol, volume, entry, quote, available) || available < grossTarget) return 0.0;
   double left = 0.0, right = MathAbs(quote - entry);
   for(int n = 0; n < 60; n++)
   {
      double distance = (left + right) * 0.5;
      double value = 0.0;
      if(!OrderCalcProfit((ENUM_ORDER_TYPE)orderType, _Symbol, volume, entry, buy ? entry + distance : entry - distance, value)) return 0.0;
      if(value >= grossTarget) right = distance; else left = distance;
   }
   double raw = buy ? entry + right : entry - right;
   double candidate = buy ? -MathFloor((-raw + tickSize * 1e-8) / tickSize) * tickSize
                          : MathFloor((raw + tickSize * 1e-8) / tickSize) * tickSize;
   double verified = 0.0;
   if(!OrderCalcProfit((ENUM_ORDER_TYPE)orderType, _Symbol, volume, entry, candidate, verified)) return 0.0;
   if(verified + 1e-8 < grossTarget) candidate += buy ? tickSize : -tickSize;
   return NormalizeDouble(candidate, _Digits);
}

void ManageProfitLadder()
{
   double freshRate = AccountUnitsPerUsd();
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      if(!m_position.SelectByIndex(i) || m_position.Magic() != InpMagic || m_position.Symbol() != _Symbol) continue;
      ulong ticket = m_position.Ticket(), identifier = (ulong)m_position.Identifier();
      string prefix = "L" + (string)identifier;
      string floorKey = GvKey(prefix + "F"), closeKey = GvKey(prefix + "C");
      string rateKey = GvKey(prefix + "R"), retryKey = GvKey(prefix + "T");
      string bookedKey = GvKey(prefix + "N");
      double floorUsd = GlobalVariableCheck(floorKey) ? GlobalVariableGet(floorKey) : -1.0;
      bool closing = GlobalVariableCheck(closeKey) && GlobalVariableGet(closeKey) > 0.0;
      // A triggered exit survives restart/recovery even if history/FX is unavailable.
      double booked = 0.0;
      bool historyReady = PositionBookedNet(identifier, booked);
      if(!historyReady && GlobalVariableCheck(bookedKey)) booked = GlobalVariableGet(bookedKey);
      bool costsReady = historyReady || GlobalVariableCheck(bookedKey);
      double rate = freshRate > 0.0 ? freshRate : GlobalVariableCheck(rateKey) ? GlobalVariableGet(rateKey) : 0.0;
      if(!closing && (rate <= 0.0 || !costsReady))
      { g_profit_ladder_text = "Ladder waiting for broker FX / position costs"; continue; }
      // History selection does not select a position; re-read ownership and identity.
      if(!m_position.SelectByTicket(ticket) || m_position.Magic() != InpMagic || m_position.Symbol() != _Symbol ||
         (ulong)m_position.Identifier() != identifier) continue;
      double costs = booked + m_position.Swap();
      double netUsd = rate > 0.0 ? (m_position.Profit() + costs) / rate : 0.0;
      // Stale FX can enforce an existing floor using the last saved rate, not arm a new one.
      double nextFloor = freshRate > 0.0 && historyReady ? ProfitLadderFloor(netUsd) : -1.0;
      if(!closing && nextFloor > floorUsd)
      {
         floorUsd = nextFloor;
         GlobalVariableSet(floorKey, floorUsd);
         GlobalVariableSet(rateKey, rate);
         GlobalVariableSet(bookedKey, booked);
         GlobalVariablesFlush(); // intent is durable BEFORE attempting broker protection
      }
      if(floorUsd < 0.0 && !closing) continue;
      bool buy = m_position.PositionType() == POSITION_TYPE_BUY;
      double entry = m_position.PriceOpen(), sl = m_position.StopLoss();
      double quote = SymbolInfoDouble(_Symbol, buy ? SYMBOL_BID : SYMBOL_ASK);
      if(!closing && (floorUsd == 0.0 ? EntryStopHit(buy, entry, quote) : ProfitFloorHit(netUsd, floorUsd)))
      {
         closing = true;
         GlobalVariableSet(closeKey, 1.0); GlobalVariablesFlush();
      }
      if(closing)
      {
         g_profit_ladder_text = "Profit floor touched / full-close retry";
         if(!m_trade.PositionClose(ticket) || m_trade.ResultRetcode() != TRADE_RETCODE_DONE)
            PrintFormat("Jenvu profit ladder full-close retry: %u", m_trade.ResultRetcode());
         continue; // never abandon a triggered exit because profit recovered
      }
      g_profit_ladder_text = floorUsd == 0.0 ? "Legacy entry SL retained / no new breakeven" :
         StringFormat("Protecting +$%.2f net target / full lot", floorUsd);
      if(historyReady && booked != GlobalVariableGet(bookedKey))
      { GlobalVariableSet(bookedKey, booked); GlobalVariablesFlush(); }
      double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
      if(tickSize <= 0.0) continue;
      // Avoid repeating inversion when the broker already has equal/better protection.
      double protectedGross = 0.0;
      if(sl > 0.0 && (buy ? sl >= entry : sl <= entry))
      {
         if(floorUsd == 0.0) continue;
         if(OrderCalcProfit(buy ? ORDER_TYPE_BUY : ORDER_TYPE_SELL, _Symbol, m_position.Volume(), entry, sl, protectedGross) &&
            protectedGross + costs >= floorUsd * rate - 1e-8) continue;
      }
      // Keep old v8.06 armed exits and broker stops, but never submit a new entry stop.
      if(floorUsd <= 0.0) continue;
      double candidate = ProfitFloorStop(buy, entry, quote, m_position.Volume(), floorUsd * rate - costs, tickSize);
      if(!CanImproveTrail(buy, entry, sl, candidate, tickSize)) continue;
      double clearance = MathMax(SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL),
                                 SymbolInfoInteger(_Symbol, SYMBOL_TRADE_FREEZE_LEVEL)) * _Point;
      if(!CanSubmitTrail(buy, sl, candidate, quote, clearance)) continue;
      datetime now = TimeCurrent();
      if(GlobalVariableCheck(retryKey) && now - (datetime)GlobalVariableGet(retryKey) < 1) continue;
      GlobalVariableSet(retryKey, (double)now); GlobalVariablesFlush();
      if(!m_trade.PositionModify(ticket, candidate, m_position.TakeProfit()) || m_trade.ResultRetcode() != TRADE_RETCODE_DONE)
         PrintFormat("Jenvu profit ladder SL retry: %u", m_trade.ResultRetcode());
      else Print("Jenvu profit ladder: ", _Symbol, " | USD floor ", floorUsd, " | SL ", candidate);
   }
}

//===================================================================
// FULL-LOT H1 TRAIL: durable activation and best closed-candle candidate, no partial/BE
//===================================================================
void ManageCandleTrail()
{
   datetime closedBar = iTime(_Symbol, PERIOD_H1, 1);
   if(closedBar <= 0) return;
   double low = iLow(_Symbol, PERIOD_H1, 1);
   double high = iHigh(_Symbol, PERIOD_H1, 1);
   double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
   if(tickSize <= 0.0 || low <= 0.0 || high < low) return;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      if(!m_position.SelectByIndex(i) || m_position.Magic() != InpMagic || m_position.Symbol() != _Symbol) continue;
      ulong ticket = m_position.Ticket();
      ulong identifier = (ulong)m_position.Identifier();
      bool buy = m_position.PositionType() == POSITION_TYPE_BUY;
      double entry = m_position.PriceOpen();
      double quote = SymbolInfoDouble(_Symbol, buy ? SYMBOL_BID : SYMBOL_ASK);
      string prefix = "H" + (string)identifier;
      string armedKey = GvKey(prefix + "A"), barKey = GvKey(prefix + "B");
      string targetKey = GvKey(prefix + "S"), retryKey = GvKey(prefix + "T");
      if(!GlobalVariableCheck(armedKey))
      {
         if(!TrailTriggerHit(buy, entry, quote, TrailTriggerDistance(g_symbol_kind))) continue;
         GlobalVariableSet(armedKey, 1.0); GlobalVariablesFlush();
      }
      // Never derive a profit stop from a pre-entry candle or a forming H1 candle.
      if(closedBar + PeriodSeconds(PERIOD_H1) <= (datetime)m_position.Time()) continue;
      if(!GlobalVariableCheck(barKey) || (datetime)GlobalVariableGet(barKey) != closedBar)
      {
         double candidate = NormalizeDouble(CandleTrailPrice(buy, low, high, g_sl_buffer, tickSize), _Digits);
         double previous = GlobalVariableCheck(targetKey) ? GlobalVariableGet(targetKey) : 0.0;
         if(CanImproveTrail(buy, entry, previous, candidate, tickSize))
            GlobalVariableSet(targetKey, candidate);
         GlobalVariableSet(barKey, (double)closedBar); GlobalVariablesFlush();
      }
      if(!GlobalVariableCheck(targetKey)) continue;
      double target = GlobalVariableGet(targetKey);
      // Read back the broker position on every retry; preserve a better manually set stop/TP.
      if(!m_position.SelectByTicket(ticket) || m_position.Magic() != InpMagic || m_position.Symbol() != _Symbol ||
         (ulong)m_position.Identifier() != identifier) continue;
      double sl = m_position.StopLoss();
      if(!CanImproveTrail(buy, entry, sl, target, tickSize)) continue;
      quote = SymbolInfoDouble(_Symbol, buy ? SYMBOL_BID : SYMBOL_ASK);
      double clearance = MathMax(SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL),
                                 SymbolInfoInteger(_Symbol, SYMBOL_TRADE_FREEZE_LEVEL)) * _Point;
      if(!CanSubmitTrail(buy, sl, target, quote, clearance)) continue;
      datetime now = TimeCurrent();
      if(GlobalVariableCheck(retryKey) && now - (datetime)GlobalVariableGet(retryKey) < 3) continue;
      GlobalVariableSet(retryKey, (double)now); GlobalVariablesFlush();
      if(!m_trade.PositionModify(ticket, target, m_position.TakeProfit()) || m_trade.ResultRetcode() != TRADE_RETCODE_DONE)
         PrintFormat("Jenvu H1 trail retry needed: %u", m_trade.ResultRetcode());
      else Print("Jenvu H1 profit trail: ", _Symbol, " | SL ", target);
   }
}

//===================================================================
// LOT SIZE: Gold/BTC balance-scaled; EURUSD retains 1.5% SL risk
//===================================================================
double RiskLot(bool buy, double entry, double sl)
{
   double balance = AccountInfoDouble(ACCOUNT_BALANCE);
   if(balance < MIN_ACCOUNT_BALANCE) return 0.0;
   if(g_symbol_kind == 1 || g_symbol_kind == 2)
   {
      double step = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);
      double minLot = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
      double maxLot = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);
      if(step <= 0.0 || minLot <= 0.0 || maxLot < minLot) return 0.0;
      double scaled = TierLots(g_symbol_kind, balance);
      double lots = NormalizeDouble(MathFloor((MathMin(scaled, maxLot) + 1e-10) / step) * step, 8);
      if(lots < minLot - 1e-10) return 0.0; // never force a small account's volume up
      return lots;
   }
   double lossOneLot = 0.0;
   if(!OrderCalcProfit(buy ? ORDER_TYPE_BUY : ORDER_TYPE_SELL, _Symbol, 1.0, entry, sl, lossOneLot)) return 0.0;
   lossOneLot = MathAbs(lossOneLot);
   if(lossOneLot <= 0.0) return 0.0;
   double lots = (balance * g_risk_pct / 100.0) / lossOneLot;
   double step = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);
   double minLot = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
   double maxLot = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);
   if(step > 0.0) lots = MathFloor(lots / step) * step;
   if(lots < minLot) return 0.0;      // minimum lot would risk more than 1.5%: skip
   return MathMin(lots, maxLot);
}

//===================================================================
// NEW H1 CANDLE: entries only; exits use broker SL/TP and explicit risk guards
//===================================================================
// GvKey scopes every persistent state to account/server/symbol/magic.
string TradedSwingKey() { return GvKey("SWING"); }

bool TrySwingEntry(const JBars &b, int swing, int swingBar, string label, double depth)
{
   bool high = swing == 1;
   if(GlobalVariableCheck(TradedSwingKey()))
      g_last_traded_swing_time = (datetime)GlobalVariableGet(TradedSwingKey());
   if(!CanTradeSwing(b.t[swingBar], (long)g_last_traded_swing_time))
   { g_last_signal_text = label + ": swing already traded"; return false; }
   int sweep = SweepVerdict(b, high, swingBar);
   int pa = PriceActionVerdict(b, high, swingBar);
   if(sweep == 0 && pa == 0) return false;
   if(!SwingDeepEnough(depth, JAtr(b, swingBar)))
   { g_last_signal_text = label + ": swing too small (chop)"; return false; }
   string sweepTxt = sweep == 2 ? "Sweep strong" : sweep == 1 ? "Sweep confirmed" : "";
   string paTxt = pa == 1 ? "Pin rejection" : pa == 2 ? "Engulfing" : pa == 3 ? "Strong reversal" : "";
   g_last_signal_text = label + (swingBar == 2 ? " Candle 1: " : " Candle 2: ") + sweepTxt +
      (sweepTxt != "" && paTxt != "" ? " + " : "") + paTxt;

   if(IsDayLocked() || !g_license_verified || CountOpenPositions() > 0) return false;
   if(!IsBrokerMarketOpen()) { g_last_signal_text += " (broker market closed)"; return false; }
   if(AccountInfoInteger(ACCOUNT_MARGIN_MODE) != ACCOUNT_MARGIN_MODE_RETAIL_HEDGING && PositionSelect(_Symbol))
   { g_last_signal_text += " (netting symbol already occupied)"; return false; }
   MqlDateTime utc; TimeGMT(utc);
   if(WeekendBlockedFor(g_symbol_kind, g_btc_weekends, utc.day_of_week, utc.hour)) { g_last_signal_text += " (weekend block)"; return false; }
   if(!AccountCapacityAllows(AccountInfoDouble(ACCOUNT_BALANCE), g_plan_capacity)) { g_last_signal_text += " (plan account capacity)"; return false; }
   if(IsNewsBlackoutTime()) { g_last_signal_text += " (news blackout)"; return false; }

   bool buy = !high;
   double price = high ? b.h[swingBar] : b.l[swingBar];
   double entry = buy ? SymbolInfoDouble(_Symbol, SYMBOL_ASK) : SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double spread = SymbolInfoDouble(_Symbol, SYMBOL_ASK) - SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double stopsLevel = SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL) * _Point;
   double minDist = MathMax(g_min_sl, stopsLevel + spread);
   if(buy ? entry <= price : entry >= price) { g_last_signal_text += " (price already past wick)"; return false; }
   double sl = NormalizeDouble(StopPrice(buy, price, entry, g_sl_buffer, minDist), _Digits);
   double risk = MathAbs(entry - sl);
   if(g_max_sl > 0.0 && risk > g_max_sl)
   {
      if(minDist > g_max_sl) { g_last_signal_text += " (broker stop level above max SL cap)"; return false; }
      double capDist = MathFloor(g_max_sl / _Point + 1e-6) * _Point;
      sl = NormalizeDouble(buy ? entry - capDist : entry + capDist, _Digits);
      risk = MathAbs(entry - sl);
      g_last_signal_text += " (SL clamped to max cap)";
   }
   double tp = NormalizeDouble(buy ? entry + risk * HARD_TP_R : entry - risk * HARD_TP_R, _Digits);
   double lots = RiskLot(buy, entry, sl);
   if(lots <= 0.0) { g_last_signal_text += " (lot below broker minimum / low balance)"; return false; }

   bool ok = buy ? m_trade.Buy(lots, _Symbol, 0.0, sl, tp, "Jenvu H1 " + label)
                 : m_trade.Sell(lots, _Symbol, 0.0, sl, tp, "Jenvu H1 " + label);
   uint result = m_trade.ResultRetcode();
   if(ok && (result == TRADE_RETCODE_DONE || result == TRADE_RETCODE_DONE_PARTIAL || result == TRADE_RETCODE_PLACED))
   {
      // Accepted orders (including partial fills) consume the swing, not rejected requests.
      g_last_traded_swing_time = (datetime)b.t[swingBar];
      GlobalVariableSet(TradedSwingKey(), (double)g_last_traded_swing_time);
      GlobalVariablesFlush();
      PrintFormat("Jenvu %s %.2f lots | %s | SL %s | TP(3R) %s", buy ? "BUY" : "SELL", lots, g_last_signal_text,
                  DoubleToString(sl, _Digits), DoubleToString(tp, _Digits));
      return true;
   }
   PrintFormat("Jenvu order refused: %d %s", result, m_trade.ResultRetcodeDescription());
   return false;
}

void ProcessClosedCandle()
{
   JBars b;
   if(!LoadBars(0, b)) return;
   // Consume the old window now: it cannot survive beyond Candle 2 or queue a blocked signal.
   int pending = g_pending_swing;
   long pendingTime = (long)g_pending_swing_time;
   double pendingDepth = g_pending_depth;
   string pendingLabel = g_pending_label;
   g_pending_swing = 0;
   g_pending_swing_time = 0;

   int swing = DetectSwing(b);
   if(swing != 0)
   {
      bool high = swing == 1;
      double price = high ? b.h[2] : b.l[2];
      string label = SwingName(swing, price);
      double opposite = high ? g_last_swing_low : g_last_swing_high;
      double depth = opposite > 0.0 ? (high ? price - opposite : opposite - price) : 0.0;
      g_last_swing_text = StringFormat("%s @ %s", label, DoubleToString(price, _Digits));
      if(high) g_last_swing_high = price; else g_last_swing_low = price;

      // A HH/LH/HL/LL label alone never closes an existing trade.
      int sweep = SweepVerdict(b, high);
      int pa = PriceActionVerdict(b, high);
      if(sweep == 0 && pa == 0)
      {
         g_last_signal_text = label + ": Candle 1 no sweep / price action; waiting Candle 2";
         if(SwingDeepEnough(depth, JAtr(b, 2)))
         {
            g_pending_swing = swing;
            g_pending_swing_time = (datetime)b.t[2];
            g_pending_depth = depth; // anchor depth to the original opposite swing
            g_pending_label = label;
         }
      }
      else if(TrySwingEntry(b, swing, 2, label, depth)) return;
   }

   if(pending == 0) return;
   if(GlobalVariableCheck(TradedSwingKey()))
      g_last_traded_swing_time = (datetime)GlobalVariableGet(TradedSwingKey());
   if(!DelayedSwingEligible(b, pending, pendingTime, (long)g_last_traded_swing_time))
   { g_last_signal_text = pendingLabel + ": Candle 2 cancelled (wick / duplicate / expired)"; return; }
   if(SweepVerdict(b, pending == 1, 3) == 0 && PriceActionVerdict(b, pending == 1, 3) == 0)
   { g_last_signal_text = pendingLabel + ": Candle 2 no confirmation; setup expired"; return; }
   TrySwingEntry(b, pending, 3, pendingLabel, pendingDepth);
}

//===================================================================
// MT5 EVENTS
//===================================================================
int OnInit()
{
   g_symbol_kind = SymbolKind(_Symbol);
   if(g_symbol_kind < 0)
   {
      Alert("Jenvu EA: Unsupported symbol! Only EURUSD, XAUUSD, BTCUSD allowed.");
      return INIT_FAILED;
   }
   if(!IsAllowedChartTimeframe((int)_Period))
   {
      Alert("Jenvu EA only runs on H1 timeframe! Attachment refused.");
      return INIT_FAILED;
   }
   SetupSymbolRules();
   if(GlobalVariableCheck(TradedSwingKey()))
      g_last_traded_swing_time = (datetime)GlobalVariableGet(TradedSwingKey());
   m_trade.SetExpertMagicNumber(InpMagic);
   m_trade.SetDeviationInPoints(MAX_SLIPPAGE_POINTS);
   m_trade.SetTypeFillingBySymbol(_Symbol);

   CheckDayReset();
   CheckLicenseAndUpdatePlan(true);
   if(!g_license_verified)
   {
      Alert("Jenvu EA license: ", g_license_plan, ". MyIP aur https://jenvu.com WebRequest permission check karein.");
      if(CountOpenPositions() == 0 && !g_license_pending) return INIT_FAILED;
      // Transient outages stay attached and retry; new entries remain disabled.
      // Existing owned positions must retain local protection during a service outage.
      Alert("Jenvu Safety Mode: new entries disabled; existing owned trade protection active.");
   }
   SeedSwings();
   g_last_bar_time = iTime(_Symbol, PERIOD_H1, 0);
   if(!EventSetTimer(3)) return INIT_FAILED;
   g_initialized = true;
   g_hud_day_status = "Scanning H1";
   if(g_license_verified) Alert("Jenvu EA v", EA_VERSION, ": License verified. Plan: ", g_license_plan, " | ", _Symbol, " H1");
   SendBotReport("start");
   OnTimer();
   return INIT_SUCCEEDED;
}

void OnDeinit(const int reason)
{
   if(g_initialized) SendBotReport("stop", StopReason(reason));
   g_initialized = false;
   EventKillTimer();
   ObjectDelete(0, "JenvuStatus_" + (string)InpMagic);
   Comment("");
}

void OnTick()
{
   if(!g_initialized) return;
   CheckDayReset();

   double dayNet = GetTodayClosedProfit() + GetFloatingProfit();
   if(IsDayLocked())
   {
      if(CountOpenPositions() > 0) CloseAllPositions(g_hud_day_status);
   }
   else if(DailyLossHit(dayNet, g_day_start_balance, g_loss_pct))
   {
      LockDay(StringFormat("Daily %.2f%% loss breaker - locked until 00:00 UTC", g_loss_pct));
      CloseAllPositions("Daily loss breaker");
   }
   else if(g_target_configured && dayNet >= g_daily_target_usd)
   {
      g_target_hit = true;
      LockDay(StringFormat("Daily target reached (+$%.2f) - locked", dayNet));
      CloseAllPositions("Daily plan target reached");
   }
   else if(ConsecutiveLossesToday() >= MAX_CONSECUTIVE_LOSSES)
   {
      LockDay("2 losses in a row - locked until 00:00 UTC");
      CloseAllPositions("2 losses in a row");
   }

   MqlDateTime utc; TimeGMT(utc);
   if(WeekendBlockedFor(g_symbol_kind, g_btc_weekends, utc.day_of_week, utc.hour) && CountOpenPositions() > 0)
      CloseAllPositions("Friday 20:00 UTC weekend flat");

   { // Local protection is independent of server/news availability; rejected closes still need protection.
      ManageProfitLadder(); // every tick, independently of H1 candle confirmation
      ManageCandleTrail();  // can only improve, never loosen the ladder's broker SL
   }

   datetime bar = iTime(_Symbol, PERIOD_H1, 0);
   if(bar != 0 && bar != g_last_bar_time)
   {
      g_last_bar_time = bar;
      ProcessClosedCandle();
   }

   if(IsDayLocked()) return;
   if(!g_license_verified) g_hud_day_status = "License refused - new entries locked";
   else if(WeekendBlockedFor(g_symbol_kind, g_btc_weekends, utc.day_of_week, utc.hour)) g_hud_day_status = "Weekend shield (no entries)";
   else if(!IsBrokerMarketOpen()) g_hud_day_status = "Broker market closed (no entries)";
   else if(!AccountCapacityAllows(AccountInfoDouble(ACCOUNT_BALANCE), g_plan_capacity)) g_hud_day_status = "Plan account capacity exceeded (no entries)";
   else if(IsNewsBlackoutTime()) g_hud_day_status = "MT5 high-impact news (no entries)";
   else if(CountOpenPositions() > 0) g_hud_day_status = "In trade - full lot / USD ladder + H1 trail / original 3R TP";
   else g_hud_day_status = "Scanning H1 for fresh high/low";
}

// One colored status, evaluated on timer too so a flat chart never shows stale ACTIVE.
string DrawBotStatus()
{
   MqlDateTime utc; TimeGMT(utc);
   bool tradingAllowed = TerminalInfoInteger(TERMINAL_TRADE_ALLOWED) && MQLInfoInteger(MQL_TRADE_ALLOWED) &&
                         AccountInfoInteger(ACCOUNT_TRADE_ALLOWED) && AccountInfoInteger(ACCOUNT_TRADE_EXPERT);
   int code = BotStatusCode(IsDayLocked(), g_license_verified,
      WeekendBlockedFor(g_symbol_kind, g_btc_weekends, utc.day_of_week, utc.hour),
      IsBrokerMarketOpen(), AccountCapacityAllows(AccountInfoDouble(ACCOUNT_BALANCE), g_plan_capacity),
      IsNewsBlackoutTime(), tradingAllowed, CountOpenPositions() > 0);
   bool active = code == 0 || code == 1;
   string status;
   if(code == 2) status = "LOCKED (" + g_hud_day_status + ")";
   else if(code == 3) status = g_license_pending ? "PAUSED (License connection retry)" : "REFUSED (" + g_license_plan + ")";
   else if(code == 4) status = "PAUSED (Weekend shield)";
   else if(code == 5) status = "PAUSED (Broker market closed)";
   else if(code == 6) status = "PAUSED (Plan account capacity)";
   else if(code == 7) status = "PAUSED (MT5 high-impact news)";
   else if(code == 8) status = "PAUSED (Algo Trading permission off)";
   else status = code == 1 ? "ACTIVE (In trade)" : "ACTIVE (Scanning H1 swings)";
   string name = "JenvuStatus_" + (string)InpMagic;
   if(ObjectFind(0, name) < 0) ObjectCreate(0, name, OBJ_LABEL, 0, 0, 0);
   ObjectSetInteger(0, name, OBJPROP_CORNER, CORNER_RIGHT_UPPER);
   ObjectSetInteger(0, name, OBJPROP_ANCHOR, ANCHOR_RIGHT_UPPER);
   ObjectSetInteger(0, name, OBJPROP_XDISTANCE, 16);
   ObjectSetInteger(0, name, OBJPROP_YDISTANCE, 24);
   ObjectSetInteger(0, name, OBJPROP_FONTSIZE, 10);
   ObjectSetInteger(0, name, OBJPROP_COLOR, active ? clrLimeGreen : clrOrangeRed);
   ObjectSetInteger(0, name, OBJPROP_SELECTABLE, false);
   ObjectSetString(0, name, OBJPROP_FONT, "Consolas");
   ObjectSetString(0, name, OBJPROP_TEXT, active ? "[ ACTIVE ]" : "[ PAUSED ]");
   return status;
}

void OnTimer()
{
   CheckDayReset();
   CheckLicenseAndUpdatePlan();
   SendBotReport();
   ManageProfitLadder();
   ManageCandleTrail();

   double dayNet = GetTodayClosedProfit() + GetFloatingProfit();
   string pos = "Flat";
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(m_position.SelectByIndex(i) && m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol)
      {
         double pips = (m_position.PositionType() == POSITION_TYPE_BUY ? m_position.PriceCurrent() - m_position.PriceOpen()
                                                                       : m_position.PriceOpen() - m_position.PriceCurrent()) / g_pip;
         pos = StringFormat("%s %.2f @ %s | %+.1f pips | $%+.2f", m_position.PositionType() == POSITION_TYPE_BUY ? "BUY" : "SELL",
                            m_position.Volume(), DoubleToString(m_position.PriceOpen(), _Digits), pips, m_position.Profit());
      }

   string hud = "==============================================\n";
   hud += "  JENVU INSTITUTIONAL EA - H1 SWING ENGINE (v" + EA_VERSION + ")\n";
   hud += "==============================================\n";
   hud += StringFormat(" License        : %s (%s)\n", g_license_verified ? "VALID" : "REFUSED", g_license_plan);
   hud += StringFormat(" Chart          : %s H1\n", _Symbol);
   MqlDateTime utc; TimeGMT(utc);
   bool weekend = WeekendBlockedFor(g_symbol_kind, g_btc_weekends, utc.day_of_week, utc.hour);
   hud += StringFormat(" Market         : %s\n", weekend ? "OFF (Weekend Shield)" : !IsBrokerMarketOpen() ? "OFF (Broker session / quotes)" : g_symbol_kind == 2 && g_btc_weekends ? "ON (24/7 Crypto allowed)" : "ON");
   hud += " Status         : " + DrawBotStatus() + "\n";
   hud += StringFormat(" Last swing     : %s\n", g_last_swing_text);
   hud += StringFormat(" Last signal    : %s\n", g_last_signal_text);
   hud += StringFormat(" Position       : %s\n", pos);
   hud += StringFormat(" Profit ladder  : %s\n", CountOpenPositions() > 0 ? g_profit_ladder_text : "Flat / waits for +$10 net");
   hud += StringFormat(" Today's P&L    : $%+.2f | Target $%.2f (%.2f%%; Free 0 = USD) | Loss guard %.1f%%\n", dayNet, g_daily_target_usd, g_daily_target_pct, g_loss_pct);
   if(g_symbol_kind == 1 || g_symbol_kind == 2)
      hud += StringFormat(" Balance        : $%.2f | Tier lot: %.2f (SL-dependent risk)\n", AccountInfoDouble(ACCOUNT_BALANCE), TierLots(g_symbol_kind, AccountInfoDouble(ACCOUNT_BALANCE)));
   else
      hud += StringFormat(" Balance        : $%.2f | Risk %.1f%% per trade\n", AccountInfoDouble(ACCOUNT_BALANCE), g_risk_pct);
   Comment(hud);
}
