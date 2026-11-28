//+------------------------------------------------------------------+
//|                                                     Jenvu EA.mq5 |
//|                                  Copyright 2026, Jenvu Platform  |
//|                                           https://www.jenvu.com  |
//+------------------------------------------------------------------+
#property copyright   "Copyright 2026, Jenvu Platform"
#property link        "https://www.jenvu.com"
#property version     "7.20"
#property description "Jenvu Institutional M15 EUR/USD Scalp & Trend EA"

#include <Trade\Trade.mqh>
#include <Trade\PositionInfo.mqh>
#include <Trade\OrderInfo.mqh>

//--- USER INPUTS (Clean Settings - Only 2 visible to trader)
input group "=== Jenvu Configuration ==="
input string   MyIP              = "";        // MyIP (License & Plan Target Sync)
input ulong    InpMagic          = 9244;      // Magic Number

//--- INTERNAL HARD-CODED ARCHITECTURE CONSTANTS (Hidden from Trader)
#define BASE_CAPITAL             2500.0       // Base balance for 0.12 lot scaling
#define BASE_LOT_PER_ORDER       0.12         // Base lot per order on $2,500
#define MIN_ACCOUNT_BALANCE      300.0        // Minimum balance required to trade
#define CLUSTER_ORDERS_COUNT     3            // 3 split orders per signal

//--- Targets (Pips)
#define TP1_PIPS                 8.0          // Order 1 Quick Lock
#define TP2_PIPS                 14.0         // Order 2 Main Target
#define TP3_PIPS                 20.0         // Order 3 Trend Runner
#define BREAKEVEN_TRIGGER_PIPS   5.0          // Floating pips to trigger BE
#define BREAKEVEN_LOCK_PIPS      0.5          // Lock profit buffer on BE

//--- Risk Clamps
#define STRUCTURAL_SL_BUFFER_PIPS 2.0         // Buffer behind swing high/low
#define MIN_SL_PIPS              8.0          // Minimum allowed SL
#define MAX_SL_PIPS              12.0         // Maximum allowed SL (Skip if larger)
#define MAX_SLIPPAGE_POINTS      10           // 1.0 pip max slippage
#define MAX_SPREAD_PIPS          1.5          // 1.5 pips spread filter

//--- Circuit Breakers
#define HARD_DAILY_LOSS_PCT      4.0          // 4.0% daily equity floor
#define MAX_CONSECUTIVE_LOSSES   2            // 2 cluster strikes lock the day
#define COOLDOWN_MINUTES         30           // 30-min pause after cluster close

//--- Entry Filters
#define EMA_PULLBACK_MAX_PIPS    2.5          // Distance to EMA 20/50 for pullback
#define MAX_EMA50_DIST_PIPS      15.0         // Anti-exhaustion distance to EMA 50
#define RANGE_LOOKBACK_BARS      20           // Bars for Top/Bottom 10% range guard
#define RANGE_FILTER_PCT         10.0         // 10% boundary filter

//--- News Blackout Settings
#define NEWS_BEFORE_MINUTES      45           // Minutes before red news
#define NEWS_AFTER_MINUTES       30           // Minutes after red news

//--- GLOBAL STATE VARIABLES
CTrade         m_trade;
CPositionInfo  m_position;

int            h_h1_ema20, h_h1_ema50;
int            h_m15_ema20, h_m15_ema50, h_m15_rsi;

datetime       g_last_bar_time       = 0;
datetime       g_last_cluster_close  = 0;
datetime       g_day_locked_date     = 0;

double         g_day_start_balance   = 0.0;
int            g_consecutive_losses  = 0;
string         g_hud_day_status      = "Initializing";
string         g_license_plan        = "Checking...";
double         g_daily_target_usd    = 10.0;
bool           g_license_verified    = false;
datetime       g_last_license_check  = 0;

// Order tracking inside active cluster (Stores accurate Position Tickets)
ulong          g_ticket_order1       = 0;
ulong          g_ticket_order2       = 0;
ulong          g_ticket_order3       = 0;
double         g_cluster_entry_price = 0.0;
int            g_cluster_direction   = 0; // +1 = BUY, -1 = SELL
bool           g_breakeven_applied   = false;

//+------------------------------------------------------------------+
//| Extract Position Ticket from Trade Deal                          |
//+------------------------------------------------------------------+
ulong GetPositionTicketFromDeal(ulong dealTicket)
{
   if(dealTicket > 0 && HistoryDealSelect(dealTicket))
   {
      ulong posId = HistoryDealGetInteger(dealTicket, DEAL_POSITION_ID);
      if(posId > 0) return posId;
   }
   return dealTicket;
}

//+------------------------------------------------------------------+
//| High-Impact News Blackout Check (MT5 Built-in Calendar)          |
//+------------------------------------------------------------------+
bool IsNewsBlackoutTime()
{
   datetime nowGMT = TimeGMT();
   datetime checkFrom = nowGMT - (NEWS_AFTER_MINUTES * 60);
   datetime checkTo   = nowGMT + (NEWS_BEFORE_MINUTES * 60);

   MqlCalendarValue values[];
   // Look for USD high-impact news
   int count = CalendarValueHistory(values, checkFrom, checkTo, NULL, "USD");
   for(int i = 0; i < count; i++)
   {
      MqlCalendarEvent event;
      if(CalendarEventById(values[i].event_id, event))
      {
         if(event.importance == CALENDAR_IMPORTANCE_HIGH)
            return true;
      }
   }

   // Look for EUR high-impact news
   count = CalendarValueHistory(values, checkFrom, checkTo, NULL, "EUR");
   for(int i = 0; i < count; i++)
   {
      MqlCalendarEvent event;
      if(CalendarEventById(values[i].event_id, event))
      {
         if(event.importance == CALENDAR_IMPORTANCE_HIGH)
            return true;
      }
   }

   return false;
}

//+------------------------------------------------------------------+
//| Dynamic Lot Calculator with Broker Step Snapping                 |
//+------------------------------------------------------------------+
double CalculateDynamicLot()
{
   double balance = AccountInfoDouble(ACCOUNT_BALANCE);
   if(balance < MIN_ACCOUNT_BALANCE)
      return 0.0;

   double rawLot = (balance / BASE_CAPITAL) * BASE_LOT_PER_ORDER;
   double step   = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);
   double minLot = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
   double maxLot = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);

   if(step > 0.0)
      rawLot = MathFloor(rawLot / step) * step;

   double cleanLot = MathMin(MathMax(rawLot, minLot), maxLot);
   return NormalizeDouble(cleanLot, 2);
}

//+------------------------------------------------------------------+
//| License & Plan Target Sync (Server WebRequest + Secure Cache)    |
//+------------------------------------------------------------------+
void CheckLicenseAndUpdatePlan()
{
   if(StringLen(MyIP) < 7)
   {
      g_license_verified = false;
      g_license_plan     = "Unregistered (Set MyIP)";
      g_daily_target_usd = 10.0;
      return;
   }

   // Periodic check: once per hour if verified
   if(g_license_verified && (TimeCurrent() - g_last_license_check) < 3600)
      return;

   string url = "https://jenvu.com/api/public/licenses/validate";
   string headers = "Content-Type: application/json\r\n";
   string postData = StringFormat("{\"ip\":\"%s\",\"account\":%I64u}", MyIP, AccountInfoInteger(ACCOUNT_LOGIN));
   char post[], result[];
   string resultHeaders;
   StringToCharArray(postData, post, 0, WHOLE_ARRAY, CP_UTF8);

   ResetLastError();
   int res = WebRequest("POST", url, headers, 3000, post, result, resultHeaders);

   double balance = AccountInfoDouble(ACCOUNT_BALANCE);

   if(res == 200)
   {
      string response = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
      g_license_verified = true;
      g_last_license_check = TimeCurrent();

      if(StringFind(response, "\"plan\":\"ultra\"") >= 0)
      {
         g_license_plan = "Ultra 6%";
         g_daily_target_usd = NormalizeDouble(balance * 0.06, 2);
      }
      else if(StringFind(response, "\"plan\":\"elite\"") >= 0)
      {
         g_license_plan = "Elite 4%";
         g_daily_target_usd = NormalizeDouble(balance * 0.04, 2);
      }
      else if(StringFind(response, "\"plan\":\"free\"") >= 0)
      {
         g_license_plan = "Free ($10)";
         g_daily_target_usd = 10.0;
      }
      else
      {
         g_license_plan = "Pro 2%";
         g_daily_target_usd = NormalizeDouble(balance * 0.02, 2);
      }
      if(g_daily_target_usd < 10.0) g_daily_target_usd = 10.0;
   }
   else
   {
      // 24-Hour Offline Grace Cache (Only for previously verified users)
      if(g_last_license_check > 0 && (TimeCurrent() - g_last_license_check) < 86400)
      {
         g_license_verified = true;
         Print("Jenvu EA: Licensing server offline. Running on valid 24hr cached license.");
      }
      else
      {
         // Strict Security: Unverified if never validated
         g_license_verified = false;
         g_license_plan     = "Unverified (Server Check Failed)";
         g_daily_target_usd = 10.0;
      }
   }
}

//+------------------------------------------------------------------+
//| Day Reset Check (Server Midnight)                                |
//+------------------------------------------------------------------+
void CheckDayReset()
{
   MqlDateTime dt;
   TimeCurrent(dt);
   datetime today = StringToTime(StringFormat("%04d.%02d.%02d 00:00", dt.year, dt.mon, dt.day));

   if(g_day_locked_date != 0 && g_day_locked_date < today)
   {
      g_day_locked_date    = 0;
      g_consecutive_losses = 0;
      g_day_start_balance  = AccountInfoDouble(ACCOUNT_BALANCE);
      g_hud_day_status     = "Trading Active";
   }
}

//+------------------------------------------------------------------+
//| Calculate Closed Today Profit for this Magic (Server Midnight)   |
//+------------------------------------------------------------------+
double GetTodayClosedProfit()
{
   MqlDateTime dt;
   TimeCurrent(dt);
   datetime today_start = StringToTime(StringFormat("%04d.%02d.%02d 00:00", dt.year, dt.mon, dt.day));

   HistorySelect(today_start, TimeCurrent());
   int total_deals = HistoryDealsTotal();
   double profit = 0.0;

   for(int i = 0; i < total_deals; i++)
   {
      ulong ticket = HistoryDealGetTicket(i);
      if(ticket > 0 && HistoryDealGetInteger(ticket, DEAL_MAGIC) == InpMagic)
      {
         if(HistoryDealGetInteger(ticket, DEAL_ENTRY) == DEAL_ENTRY_OUT)
         {
            profit += HistoryDealGetDouble(ticket, DEAL_PROFIT);
            profit += HistoryDealGetDouble(ticket, DEAL_SWAP);
            profit += HistoryDealGetDouble(ticket, DEAL_COMMISSION);
         }
      }
   }
   return profit;
}

//+------------------------------------------------------------------+
//| Calculate Floating Profit for this Magic Number                  |
//+------------------------------------------------------------------+
double GetFloatingProfit()
{
   double floating = 0.0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      if(m_position.SelectByIndex(i))
      {
         if(m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol)
            floating += m_position.Profit() + m_position.Swap();
      }
   }
   return floating;
}

//+------------------------------------------------------------------+
//| Count Open Positions for Magic                                   |
//+------------------------------------------------------------------+
int CountOpenPositions()
{
   int count = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      if(m_position.SelectByIndex(i))
      {
         if(m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol)
            count++;
      }
   }
   return count;
}

//+------------------------------------------------------------------+
//| Close All Orders for this Magic Number                           |
//+------------------------------------------------------------------+
void CloseAllPositions(string reason)
{
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      if(m_position.SelectByIndex(i))
      {
         if(m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol)
         {
            m_trade.PositionClose(m_position.Ticket());
         }
      }
   }
   g_ticket_order1 = 0;
   g_ticket_order2 = 0;
   g_ticket_order3 = 0;
   g_last_cluster_close = TimeCurrent();
   Print("All Jenvu positions closed: ", reason);
}

//+------------------------------------------------------------------+
//| Check Structural SL Clamped (8.0 to 12.0 Pips)                   |
//+------------------------------------------------------------------+
double CalculateStructuralSL(int signalType, double entryPrice)
{
   double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   double pipsFactor = (digits == 3 || digits == 5) ? 10.0 : 1.0;
   double pipVal = point * pipsFactor;

   MqlRates rates[];
   ArraySetAsSeries(rates, true);
   if(CopyRates(_Symbol, PERIOD_M15, 1, 15, rates) < 15)
      return 0.0;

   double targetSLPrice = 0.0;
   if(signalType == 1) // BUY
   {
      double lowest = rates[0].low;
      for(int i = 1; i < 15; i++)
         if(rates[i].low < lowest) lowest = rates[i].low;

      targetSLPrice = lowest - (STRUCTURAL_SL_BUFFER_PIPS * pipVal);
      double distPips = (entryPrice - targetSLPrice) / pipVal;

      if(distPips < MIN_SL_PIPS)
         targetSLPrice = entryPrice - (MIN_SL_PIPS * pipVal);
      else if(distPips > MAX_SL_PIPS)
         return 0.0; // Skip setup: SL too large!
   }
   else if(signalType == -1) // SELL
   {
      double highest = rates[0].high;
      for(int i = 1; i < 15; i++)
         if(rates[i].high > highest) highest = rates[i].high;

      targetSLPrice = highest + (STRUCTURAL_SL_BUFFER_PIPS * pipVal);
      double distPips = (targetSLPrice - entryPrice) / pipVal;

      if(distPips < MIN_SL_PIPS)
         targetSLPrice = entryPrice + (MIN_SL_PIPS * pipVal);
      else if(distPips > MAX_SL_PIPS)
         return 0.0; // Skip setup: SL too large!
   }

   return NormalizeDouble(targetSLPrice, digits);
}

//+------------------------------------------------------------------+
//| Dual-Trigger Auto-Breakeven Engine                               |
//+------------------------------------------------------------------+
void ManageBreakeven()
{
   if(CountOpenPositions() == 0 || g_cluster_entry_price <= 0.0)
      return;

   double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   double pipsFactor = (digits == 3 || digits == 5) ? 10.0 : 1.0;
   double pipVal = point * pipsFactor;
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);

   bool triggerBE = false;

   // Trigger A: Floating profit reaches +5.0 pips
   if(g_cluster_direction == 1 && (bid - g_cluster_entry_price) >= (BREAKEVEN_TRIGGER_PIPS * pipVal))
      triggerBE = true;
   else if(g_cluster_direction == -1 && (g_cluster_entry_price - ask) >= (BREAKEVEN_TRIGGER_PIPS * pipVal))
      triggerBE = true;

   // Trigger B: Order 1 (TP1) already closed
   if(g_ticket_order1 > 0 && !PositionSelectByTicket(g_ticket_order1))
      triggerBE = true;

   if(triggerBE && !g_breakeven_applied)
   {
      double stopLevel = SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL) * point;
      double newSL = 0.0;

      if(g_cluster_direction == 1)
         newSL = NormalizeDouble(g_cluster_entry_price + (BREAKEVEN_LOCK_PIPS * pipVal), digits);
      else
         newSL = NormalizeDouble(g_cluster_entry_price - (BREAKEVEN_LOCK_PIPS * pipVal), digits);

      for(int i = PositionsTotal() - 1; i >= 0; i--)
      {
         if(m_position.SelectByIndex(i))
         {
            if(m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol)
            {
               bool validStop = false;
               if(g_cluster_direction == 1 && (bid - newSL) > stopLevel) validStop = true;
               if(g_cluster_direction == -1 && (newSL - ask) > stopLevel) validStop = true;

               if(validStop && MathAbs(m_position.StopLoss() - newSL) > pipVal)
               {
                  m_trade.PositionModify(m_position.Ticket(), newSL, m_position.TakeProfit());
               }
            }
         }
      }
      g_breakeven_applied = true;
      Print("Dual Breakeven Activated: SL shifted to Entry + 0.5 pips.");
   }
}

//+------------------------------------------------------------------+
//| Check Cluster Completion & Update Strike Breaker (Exit Deals)    |
//+------------------------------------------------------------------+
void CheckClusterClosedState()
{
   static int lastOpenCount = 0;
   int currentCount = CountOpenPositions();

   if(lastOpenCount > 0 && currentCount == 0)
   {
      g_last_cluster_close = TimeCurrent();
      g_breakeven_applied  = false;
      g_cluster_entry_price = 0.0;

      datetime windowStart = g_last_cluster_close - 3600;
      HistorySelect(windowStart, TimeCurrent());

      double clusterNetProfit = 0.0;
      int closedDealsCount = 0;

      // Scan history specifically for closed exit deals of this cluster
      for(int i = HistoryDealsTotal() - 1; i >= 0; i--)
      {
         ulong ticket = HistoryDealGetTicket(i);
         if(ticket > 0 && HistoryDealGetInteger(ticket, DEAL_MAGIC) == InpMagic)
         {
            if(HistoryDealGetInteger(ticket, DEAL_ENTRY) == DEAL_ENTRY_OUT)
            {
               clusterNetProfit += HistoryDealGetDouble(ticket, DEAL_PROFIT);
               clusterNetProfit += HistoryDealGetDouble(ticket, DEAL_COMMISSION);
               clusterNetProfit += HistoryDealGetDouble(ticket, DEAL_SWAP);
               closedDealsCount++;
               if(closedDealsCount >= CLUSTER_ORDERS_COUNT) break;
            }
         }
      }

      if(clusterNetProfit < 0.0)
      {
         g_consecutive_losses++;
         PrintFormat("Cluster Closed at LOSS. Net: $%.2f | Consecutive Losses: %d/2", clusterNetProfit, g_consecutive_losses);
         if(g_consecutive_losses >= MAX_CONSECUTIVE_LOSSES)
         {
            MqlDateTime dtx; TimeCurrent(dtx);
            g_day_locked_date = StringToTime(StringFormat("%04d.%02d.%02d 00:00", dtx.year, dtx.mon, dtx.day));
            g_hud_day_status  = "Max Losses (2-Strike Hit) - Day Locked";
            Print("2 Consecutive Cluster Losses Hit: Trading locked until next session.");
         }
      }
      else
      {
         g_consecutive_losses = 0; // Reset on Net Profit!
         PrintFormat("Cluster Closed in PROFIT. Net: +$%.2f | Strike Reset to 0.", clusterNetProfit);
      }
   }
   lastOpenCount = currentCount;
}

//+------------------------------------------------------------------+
//| Check Trading Session Windows (Strict UTC via TimeGMT)           |
//+------------------------------------------------------------------+
bool IsInActiveSession(MqlDateTime &dt)
{
   int timeInMin = (dt.hour * 60) + dt.min;

   // Asian: 23:00 - 06:15 UTC
   if(timeInMin >= (23 * 60) || timeInMin <= (6 * 60 + 15)) return true;
   // London: 07:30 - 12:00 UTC
   if(timeInMin >= (7 * 60 + 30) && timeInMin <= (12 * 60)) return true;
   // New York: 13:30 - 18:00 UTC
   if(timeInMin >= (13 * 60 + 30) && timeInMin <= (18 * 60)) return true;

   return false;
}

//+------------------------------------------------------------------+
//| Expert initialization function (Single & Clean)                  |
//+------------------------------------------------------------------+
int OnInit()
{
   m_trade.SetExpertMagicNumber(InpMagic);
   m_trade.SetDeviationInPoints(MAX_SLIPPAGE_POINTS);
   m_trade.SetTypeFillingBySymbol(_Symbol);

   h_h1_ema20  = iMA(_Symbol, PERIOD_H1, 20, 0, MODE_EMA, PRICE_CLOSE);
   h_h1_ema50  = iMA(_Symbol, PERIOD_H1, 50, 0, MODE_EMA, PRICE_CLOSE);
   h_m15_ema20 = iMA(_Symbol, PERIOD_M15, 20, 0, MODE_EMA, PRICE_CLOSE);
   h_m15_ema50 = iMA(_Symbol, PERIOD_M15, 50, 0, MODE_EMA, PRICE_CLOSE);
   h_m15_rsi   = iRSI(_Symbol, PERIOD_M15, 14, PRICE_CLOSE);

   if(h_h1_ema20 == INVALID_HANDLE || h_h1_ema50 == INVALID_HANDLE ||
      h_m15_ema20 == INVALID_HANDLE || h_m15_ema50 == INVALID_HANDLE || h_m15_rsi == INVALID_HANDLE)
   {
      Print("Error creating indicator handles.");
      return INIT_FAILED;
   }

   g_day_start_balance = AccountInfoDouble(ACCOUNT_BALANCE);
   CheckLicenseAndUpdatePlan();

   EventSetTimer(3);
   Print("Jenvu Institutional EA v7.20 initialized successfully.");
   return INIT_SUCCEEDED;
}

//+------------------------------------------------------------------+
//| Expert deinitialization function (Single & Clean)                |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();
   IndicatorRelease(h_h1_ema20);
   IndicatorRelease(h_h1_ema50);
   IndicatorRelease(h_m15_ema20);
   IndicatorRelease(h_m15_ema50);
   IndicatorRelease(h_m15_rsi);
   Comment("");
}

//+------------------------------------------------------------------+
//| Main OnTick Execution                                            |
//+------------------------------------------------------------------+
void OnTick()
{
   CheckDayReset();

   // 1. Check Circuit Breaker (Hard Floor 4.0%)
   double closedToday   = GetTodayClosedProfit();
   double floating      = GetFloatingProfit();
   double totalDayNet   = closedToday + floating;
   double maxDailyLoss  = (g_day_start_balance * HARD_DAILY_LOSS_PCT) / 100.0;

   if(totalDayNet <= -maxDailyLoss)
   {
      CloseAllPositions("Hard Daily Loss 4% Floor Reached");
      MqlDateTime dt; TimeCurrent(dt);
      g_day_locked_date = StringToTime(StringFormat("%04d.%02d.%02d 00:00", dt.year, dt.mon, dt.day));
      g_hud_day_status  = "Emergency Stop: 4% Floor Hit";
      return;
   }

   // 2. Check Plan-Wise Daily Profit Target
   if(totalDayNet >= g_daily_target_usd)
   {
      if(CountOpenPositions() > 0)
         CloseAllPositions("Daily Profit Target Reached");

      MqlDateTime dt; TimeCurrent(dt);
      g_day_locked_date = StringToTime(StringFormat("%04d.%02d.%02d 00:00", dt.year, dt.mon, dt.day));
      g_hud_day_status  = StringFormat("Target Reached (+$%.2f) - Locked", totalDayNet);
      return;
   }

   // 3. Friday 18:00 UTC Hard Flat (Strict TimeGMT)
   MqlDateTime dtGMT;
   TimeGMT(dtGMT);
   if(dtGMT.day_of_week == 5 && dtGMT.hour >= 18)
   {
      if(CountOpenPositions() > 0)
         CloseAllPositions("Friday 18:00 UTC Weekend Flat");
      g_hud_day_status = "Weekend Flat (Friday Close)";
      return;
   }

   // 4. Manage open positions (Breakeven & Exits)
   ManageBreakeven();
   CheckClusterClosedState();

   // If already locked for the day or positions active, return
   if(g_day_locked_date != 0 || CountOpenPositions() > 0)
      return;

   // 5. Cooldown Check (30 minutes)
   if(g_last_cluster_close > 0 && (TimeCurrent() - g_last_cluster_close) < (COOLDOWN_MINUTES * 60))
   {
      g_hud_day_status = "Cooldown Active (Anti-Churn)";
      return;
   }

   // 6. Balance Check
   double lotPerOrder = CalculateDynamicLot();
   if(lotPerOrder <= 0.0)
   {
      g_hud_day_status = "Low Balance (<$300)";
      return;
   }

   // 7. Session Filter Check (Strict TimeGMT)
   if(!IsInActiveSession(dtGMT))
   {
      g_hud_day_status = "Outside Active Sessions";
      return;
   }

   // 8. High-Impact News Blackout Shield
   if(IsNewsBlackoutTime())
   {
      g_hud_day_status = "News Blackout Active (High-Impact)";
      return;
   }

   // 9. Spread Gate Check
   double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   double pipsFactor = (digits == 3 || digits == 5) ? 10.0 : 1.0;
   double pipVal = point * pipsFactor;
   double currentSpread = (SymbolInfoDouble(_Symbol, SYMBOL_ASK) - SymbolInfoDouble(_Symbol, SYMBOL_BID)) / pipVal;

   if(currentSpread > MAX_SPREAD_PIPS)
   {
      g_hud_day_status = StringFormat("Spread High (%.1f > %.1f)", currentSpread, MAX_SPREAD_PIPS);
      return;
   }

   // 10. New Bar Guard (Execute strictly on Bar Index 1 close)
   datetime currentBarTime = iTime(_Symbol, PERIOD_M15, 0);
   if(currentBarTime == g_last_bar_time)
      return;

   // --- CHECK ENTRY CONDITIONS ON CLOSED CANDLE 1 ---
   double h1_ema20[2], h1_ema50[2];
   double m15_ema20[2], m15_ema50[2], m15_rsi[2];
   MqlRates ratesM15[25], ratesH1[5];

   if(CopyBuffer(h_h1_ema20, 0, 1, 1, h1_ema20) < 1 || CopyBuffer(h_h1_ema50, 0, 1, 1, h1_ema50) < 1 ||
      CopyBuffer(h_m15_ema20, 0, 1, 1, m15_ema20) < 1 || CopyBuffer(h_m15_ema50, 0, 1, 1, m15_ema50) < 1 ||
      CopyBuffer(h_m15_rsi, 0, 1, 1, m15_rsi) < 1 ||
      CopyRates(_Symbol, PERIOD_M15, 1, 24, ratesM15) < 24 ||
      CopyRates(_Symbol, PERIOD_H1, 1, 2, ratesH1) < 2)
   {
      return;
   }

   double close1 = ratesM15[0].close;
   double open1  = ratesM15[0].open;
   double high1  = ratesM15[0].high;
   double low1   = ratesM15[0].low;
   double bodySize  = MathAbs(close1 - open1);
   double candleRange = high1 - low1;

   // Range Extremes Guard (Top 10% / Bottom 10% of last 20 candles)
   double highest20 = ratesM15[0].high;
   double lowest20  = ratesM15[0].low;
   for(int r = 1; r < RANGE_LOOKBACK_BARS; r++)
   {
      if(ratesM15[r].high > highest20) highest20 = ratesM15[r].high;
      if(ratesM15[r].low < lowest20)   lowest20  = ratesM15[r].low;
   }
   double totalRange = highest20 - lowest20;
   double rangeTop10Bound = highest20 - (totalRange * (RANGE_FILTER_PCT / 100.0));
   double rangeBot10Bound = lowest20  + (totalRange * (RANGE_FILTER_PCT / 100.0));

   // Anti-Exhaustion RSI & EMA50 distance
   double distFromM15EMA50 = MathAbs(close1 - m15_ema50[0]) / pipVal;
   bool antiExhaustion = (distFromM15EMA50 <= MAX_EMA50_DIST_PIPS) && (m15_rsi[0] >= 30.0 && m15_rsi[0] <= 70.0);

   int signal = 0;

   // BUY Signal Logic:
   bool h1_bullish = (ratesH1[0].close > h1_ema50[0]) && (h1_ema20[0] > h1_ema50[0]);
   bool m15_pullback_buy = (MathAbs(low1 - m15_ema20[0]) <= (EMA_PULLBACK_MAX_PIPS * pipVal)) ||
                           (MathAbs(low1 - m15_ema50[0]) <= (EMA_PULLBACK_MAX_PIPS * pipVal));
   bool strong_bull_body = (close1 > open1) && (candleRange > 0.0) && (bodySize / candleRange >= 0.50);
   bool not_top_range = (close1 < rangeTop10Bound);

   if(h1_bullish && m15_pullback_buy && strong_bull_body && not_top_range && antiExhaustion)
      signal = 1;

   // SELL Signal Logic:
   bool h1_bearish = (ratesH1[0].close < h1_ema50[0]) && (h1_ema20[0] < h1_ema50[0]);
   bool m15_pullback_sell = (MathAbs(high1 - m15_ema20[0]) <= (EMA_PULLBACK_MAX_PIPS * pipVal)) ||
                            (MathAbs(high1 - m15_ema50[0]) <= (EMA_PULLBACK_MAX_PIPS * pipVal));
   bool strong_bear_body = (close1 < open1) && (candleRange > 0.0) && (bodySize / candleRange >= 0.50);
   bool not_bot_range = (close1 > rangeBot10Bound);

   if(h1_bearish && m15_pullback_sell && strong_bear_body && not_bot_range && antiExhaustion)
      signal = -1;

   // Execute Cluster if Signal Found
   if(signal != 0)
   {
      double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
      double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
      double entry = (signal == 1) ? ask : bid;

      double slPrice = CalculateStructuralSL(signal, entry);
      if(slPrice <= 0.0)
      {
         Print("Setup Skipped: Structural SL exceeds 12.0 pips clamp.");
         g_last_bar_time = currentBarTime;
         return;
      }

      double tp1 = (signal == 1) ? NormalizeDouble(entry + (TP1_PIPS * pipVal), digits) : NormalizeDouble(entry - (TP1_PIPS * pipVal), digits);
      double tp2 = (signal == 1) ? NormalizeDouble(entry + (TP2_PIPS * pipVal), digits) : NormalizeDouble(entry - (TP2_PIPS * pipVal), digits);
      double tp3 = (signal == 1) ? NormalizeDouble(entry + (TP3_PIPS * pipVal), digits) : NormalizeDouble(entry - (TP3_PIPS * pipVal), digits);

      if(signal == 1)
      {
         m_trade.Buy(lotPerOrder, _Symbol, ask, slPrice, tp1, "Jenvu Q-Lock 8p");
         g_ticket_order1 = GetPositionTicketFromDeal(m_trade.ResultDeal());

         m_trade.Buy(lotPerOrder, _Symbol, ask, slPrice, tp2, "Jenvu Main 14p");
         g_ticket_order2 = GetPositionTicketFromDeal(m_trade.ResultDeal());

         m_trade.Buy(lotPerOrder, _Symbol, ask, slPrice, tp3, "Jenvu Runner 20p");
         g_ticket_order3 = GetPositionTicketFromDeal(m_trade.ResultDeal());
      }
      else
      {
         m_trade.Sell(lotPerOrder, _Symbol, bid, slPrice, tp1, "Jenvu Q-Lock 8p");
         g_ticket_order1 = GetPositionTicketFromDeal(m_trade.ResultDeal());

         m_trade.Sell(lotPerOrder, _Symbol, bid, slPrice, tp2, "Jenvu Main 14p");
         g_ticket_order2 = GetPositionTicketFromDeal(m_trade.ResultDeal());

         m_trade.Sell(lotPerOrder, _Symbol, bid, slPrice, tp3, "Jenvu Runner 20p");
         g_ticket_order3 = GetPositionTicketFromDeal(m_trade.ResultDeal());
      }

      g_cluster_entry_price = entry;
      g_cluster_direction   = signal;
      g_breakeven_applied   = false;
      PrintFormat("3-Order Cluster Opened: %s @ %.5f | SL: %.5f | Lots: 3x%.2f", (signal==1?"BUY":"SELL"), entry, slPrice, lotPerOrder);
   }

   g_last_bar_time = currentBarTime;
}

//+------------------------------------------------------------------+
//| Timer Event for HUD Display & Periodic License Sync              |
//+------------------------------------------------------------------+
void OnTimer()
{
   CheckLicenseAndUpdatePlan();

   double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   double pipsFactor = (digits == 3 || digits == 5) ? 10.0 : 1.0;
   double pipVal = point * pipsFactor;
   double spread = (SymbolInfoDouble(_Symbol, SYMBOL_ASK) - SymbolInfoDouble(_Symbol, SYMBOL_BID)) / pipVal;

   double closedToday = GetTodayClosedProfit();
   double floating    = GetFloatingProfit();
   double totalDayNet = closedToday + floating;
   double currentLot  = CalculateDynamicLot();

   string hud = "==========================================\n";
   hud += "       JENVU INSTITUTIONAL JX BOT (M15)    \n";
   hud += "==========================================\n";
   hud += StringFormat(" License Status : %s (Plan: %s)\n", (g_license_verified ? "Verified ✓" : "Unverified ✗"), g_license_plan);
   hud += StringFormat(" Account Balance: $%.2f | Dynamic Lot: 3x %.2f\n", AccountInfoDouble(ACCOUNT_BALANCE), currentLot);
   hud += StringFormat(" Today's P&L    : %s$%.2f / $%.2f Target\n", (totalDayNet >= 0 ? "+" : ""), totalDayNet, g_daily_target_usd);
   hud += StringFormat(" Strike Counter : %d/2 Consecutive Losses\n", g_consecutive_losses);
   hud += StringFormat(" Day Status     : %s\n", g_hud_day_status);
   hud += StringFormat(" Live Spread    : %.1f pips (%s)\n", spread, (spread <= MAX_SPREAD_PIPS ? "Normal" : "High"));
   hud += "==========================================";

   Comment(hud);
}
//+------------------------------------------------------------------+
