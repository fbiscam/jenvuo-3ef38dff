//+------------------------------------------------------------------+
//| Jenvu Terminal Copier.mq5                                        |
//| Copies the Jenvu Terminal Gold 30M trade to this MT5 account.    |
//| It has no strategy of its own: the website decides entry/exit.  |
//| OWNER SOURCE - compile and demo-test before any customer use.    |
//+------------------------------------------------------------------+
#property copyright "Jenvu"
#property link      "https://jenvu.com"
#property version   "1.00"
#property strict
#property description "Jenvu Terminal Copier - Gold 30M Terminal trades on MT5"

#include <Trade/Trade.mqh>
#include <Trade/PositionInfo.mqh>

input group "=== Jenvu Configuration ==="
input string   MyIP      = "";      // MyIP (registered on jenvu.com)
input ulong    InpMagic  = 9330;    // Magic Number
input double   InpLots   = 0.05;    // Lot size per Terminal trade

#define EA_VERSION          "T1.00"
#define SIGNAL_URL          "https://jenvu.com/api/public/licenses/signal"
#define REPORT_URL          "https://jenvu.com/api/public/licenses/report"
#define POLL_SECONDS        5
#define REPORT_SECONDS      60
#define MAX_ENTRY_DRIFT_R   0.5     // skip entry when broker price is further than this share of risk from the Terminal entry
#define PARTIAL_CLOSE_PCT   70.0    // booked at +1R; the rest trails one R behind
#define MAX_SLIPPAGE_POINTS 50

CTrade         m_trade;
CPositionInfo  m_position;

string   g_ip            = "";
bool     g_ready         = false;
bool     g_link_ok       = false;   // last poll answered valid:true
bool     g_feed_fresh    = false;
string   g_status        = "Starting";
string   g_last_action   = "-";
string   g_plan          = "";
int      g_server_step   = 0;       // Terminal-side R step for the held trade
datetime g_last_poll     = 0;
datetime g_last_report   = 0;
bool     g_report_started = false;
datetime g_last_close_try = 0;

//--- pure helpers (no terminal state) --------------------------------
// R steps already reached by price: 0 before +1R, 1 at +1R, 2 at +2R ...
int ReachedStep(bool buy, double open, double quote, double risk)
{
   if(risk <= 0.0) return 0;
   double r = (buy ? quote - open : open - quote) / risk;
   return r < 1.0 ? 0 : (int)MathFloor(r + 1e-9);
}

// Protective stop for a step: entry at step 1, +1R at step 2, one R behind each step.
double StepStop(bool buy, double open, double risk, int step)
{
   double locked = (step - 1) * risk;
   return buy ? open + locked : open - locked;
}

// Terminal step from the feed: +1R seen -> 1, locked_r n -> n + 1.
int ServerStep(bool r1, double lockedR)
{
   if(!r1) return 0;
   return 1 + (lockedR > 0.0 ? (int)MathFloor(lockedR + 1e-9) : 0);
}

bool EntryDriftAllowed(bool buy, double signalEntry, double price, double risk)
{
   if(risk <= 0.0) return false;
   return MathAbs(price - signalEntry) <= MAX_ENTRY_DRIFT_R * risk;
}

// Volume booked at +1R; 0 when the broker steps cannot split the position.
double PartialVolume(double volume, double step, double minVolume)
{
   if(step <= 0.0) return 0.0;
   double part = MathFloor(volume * PARTIAL_CLOSE_PCT / 100.0 / step + 1e-9) * step;
   if(part < minVolume || volume - part < minVolume - 1e-9) return 0.0;
   return part;
}

bool IsGoldSymbol(string symbol)
{
   string s = symbol;
   StringToUpper(s);
   return StringFind(s, "XAUUSD") >= 0 || StringFind(s, "GOLD") >= 0;
}

//--- tiny JSON readers (flat body only) --------------------------------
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
   string delimiter = StringSubstr(json, at + StringLen(token), 1);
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

//--- persisted state: survives restart, scoped per account/symbol/magic ---
string GvKey(string what)
{
   return StringFormat("JVTC_%I64d_%s_%I64u_%s", AccountInfoInteger(ACCOUNT_LOGIN), _Symbol, InpMagic, what);
}
double GvGet(string what)
{
   string key = GvKey(what);
   return GlobalVariableCheck(key) ? GlobalVariableGet(key) : 0.0;
}
void GvSet(string what, double value) { GlobalVariableSet(GvKey(what), value); }

void ClearHeld()
{
   GvSet("HELD", 0); GvSet("RISK", 0); GvSet("STEP", 0); GvSet("R1", 0); GvSet("CLOSE", 0);
   g_server_step = 0;
}

//--- positions owned by this EA only ---------------------------------
bool SelectOwned()
{
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(m_position.SelectByIndex(i) && m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol)
         return true;
   return false;
}

int CountOwned()
{
   int count = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(m_position.SelectByIndex(i) && m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol) count++;
   return count;
}

// Latched: once a close is decided it is retried until no owned position remains.
void CloseOwned(string reason)
{
   GvSet("CLOSE", 1);
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      if(!m_position.SelectByIndex(i) || m_position.Magic() != InpMagic || m_position.Symbol() != _Symbol) continue;
      ulong ticket = m_position.Ticket();
      if(!m_trade.PositionClose(ticket))
         PrintFormat("Jenvu Copier: close retry pending (%s), retcode %d", reason, (int)m_trade.ResultRetcode());
   }
   g_last_action = "Close: " + reason;
   if(CountOwned() == 0) ClearHeld();
}

double NormalLots(double lots)
{
   double step = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);
   double minV = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
   double maxV = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);
   if(step <= 0.0) return 0.0;
   double v = MathFloor(lots / step + 1e-9) * step;
   if(v < minV) return 0.0;
   if(v > maxV) v = maxV;
   return NormalizeDouble(v, 8);
}

bool TradingAllowed()
{
   return TerminalInfoInteger(TERMINAL_TRADE_ALLOWED) && MQLInfoInteger(MQL_TRADE_ALLOWED) &&
          AccountInfoInteger(ACCOUNT_TRADE_ALLOWED) && AccountInfoInteger(ACCOUNT_TRADE_EXPERT);
}

//--- entry -------------------------------------------------------------
bool TryEnter(double sigId, bool buy, double signalEntry, double signalSl)
{
   double risk = MathAbs(signalEntry - signalSl);
   MqlTick tick;
   if(risk <= 0.0 || !SymbolInfoTick(_Symbol, tick) || tick.bid <= 0.0 || tick.ask <= 0.0) return false;
   if(!TradingAllowed()) { g_last_action = "Entry waiting: AutoTrading is off"; return false; }
   double price = buy ? tick.ask : tick.bid;
   if(!EntryDriftAllowed(buy, signalEntry, price, risk))
   {
      g_last_action = StringFormat("Entry skipped: price %.2f too far from %.2f", price, signalEntry);
      return false;
   }
   double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   double minDist = SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL) * point + (tick.ask - tick.bid);
   if(risk <= minDist) { g_last_action = "Entry skipped: stop closer than broker minimum"; return false; }
   double lots = NormalLots(InpLots);
   if(lots <= 0.0) { g_last_action = "Entry skipped: lot size below broker minimum"; return false; }
   double stop = NormalizeDouble(buy ? price - risk : price + risk, digits);
   string comment = StringFormat("JV%.0f", sigId);
   bool sent = buy ? m_trade.Buy(lots, _Symbol, 0.0, stop, 0.0, comment) : m_trade.Sell(lots, _Symbol, 0.0, stop, 0.0, comment);
   uint rc = m_trade.ResultRetcode();
   if(!sent || (rc != TRADE_RETCODE_DONE && rc != TRADE_RETCODE_PLACED && rc != TRADE_RETCODE_DONE_PARTIAL))
   {
      g_last_action = StringFormat("Entry not accepted by broker (%d), retrying", (int)rc);
      return false;
   }
   // Saved before anything else so a restart can never open the same signal twice.
   GvSet("LAST", sigId); GvSet("HELD", sigId); GvSet("RISK", risk); GvSet("STEP", 0); GvSet("R1", 0); GvSet("CLOSE", 0);
   g_server_step = 0;
   g_last_action = StringFormat("%s %.2f lots, SL %.2f", buy ? "BUY" : "SELL", lots, stop);
   return true;
}

//--- +1R booking and one-R-behind stop ---------------------------------
bool BookPartial()
{
   if(!SelectOwned()) return true;
   double volume = m_position.Volume();
   double part = PartialVolume(volume, SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP), SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN));
   if(part <= 0.0) { g_last_action = "+1R: lot too small to split, stop moved only"; return true; }
   bool buy = m_position.PositionType() == POSITION_TYPE_BUY;
   bool ok;
   if((ENUM_ACCOUNT_MARGIN_MODE)AccountInfoInteger(ACCOUNT_MARGIN_MODE) == ACCOUNT_MARGIN_MODE_RETAIL_HEDGING)
      ok = m_trade.PositionClosePartial(m_position.Ticket(), part);
   else
      ok = buy ? m_trade.Sell(part, _Symbol, 0.0, 0.0, 0.0, "JV partial") : m_trade.Buy(part, _Symbol, 0.0, 0.0, 0.0, "JV partial");
   uint rc = m_trade.ResultRetcode();
   if(!ok || (rc != TRADE_RETCODE_DONE && rc != TRADE_RETCODE_PLACED && rc != TRADE_RETCODE_DONE_PARTIAL)) return false;
   g_last_action = StringFormat("+1R: booked %.2f lots", part);
   return true;
}

void ManagePosition()
{
   if(!SelectOwned())
   {
      if(GvGet("HELD") > 0) ClearHeld();   // broker stop or manual close: never reopened
      return;
   }
   if(GvGet("CLOSE") > 0)
   {
      // One retry a second: a closed market must not flood the broker with requests.
      if(TimeLocal() != g_last_close_try) { g_last_close_try = TimeLocal(); CloseOwned("retry"); }
      return;
   }
   double risk = GvGet("RISK");
   if(risk <= 0.0) return;
   bool buy = m_position.PositionType() == POSITION_TYPE_BUY;
   double open = m_position.PriceOpen();
   MqlTick tick;
   if(!SymbolInfoTick(_Symbol, tick) || tick.bid <= 0.0 || tick.ask <= 0.0) return;
   double quote = buy ? tick.bid : tick.ask;

   int step = (int)GvGet("STEP");
   int reached = MathMax(ReachedStep(buy, open, quote, risk), g_server_step);
   if(reached > step) { step = reached; GvSet("STEP", step); }   // steps never go back
   if(step < 1) return;

   if(GvGet("R1") < 1)
   {
      if(BookPartial()) GvSet("R1", 1);
      if(!SelectOwned()) return;
   }

   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
   double desired = NormalizeDouble(StepStop(buy, open, risk, step), digits);
   double current = m_position.StopLoss();
   bool improves = buy ? (current <= 0.0 || desired > current + point / 2.0) : (current <= 0.0 || desired < current - point / 2.0);
   if(!improves) return;
   // Price already back through the stepped stop: that stop counts as touched.
   if(buy ? quote <= desired : quote >= desired) { CloseOwned("stepped stop touched"); return; }
   double minDist = MathMax(SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL), SymbolInfoInteger(_Symbol, SYMBOL_TRADE_FREEZE_LEVEL)) * point;
   if(MathAbs(quote - desired) <= minDist) return;   // too close for the broker: retried next tick
   if(m_trade.PositionModify(m_position.Ticket(), desired, m_position.TakeProfit()))
      g_last_action = StringFormat("Stop moved to %.2f (+%dR locked)", desired, step - 1);
}

//--- website feed --------------------------------------------------------
int PostJson(string url, string payload, int timeout, string &response)
{
   char post[], result[];
   string resultHeaders;
   int bytes = StringToCharArray(payload, post, 0, WHOLE_ARRAY, CP_UTF8);
   if(bytes > 0) ArrayResize(post, bytes - 1);
   ResetLastError();
   int status = WebRequest("POST", url, "Content-Type: application/json\r\n", timeout, post, result, resultHeaders);
   response = CompactJson(CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8));
   return status;
}

void PollSignal()
{
   g_last_poll = TimeLocal();
   if(StringLen(g_ip) < 7) { g_link_ok = false; g_status = "Set MyIP (registered on jenvu.com)"; return; }
   string response;
   string payload = StringFormat("{\"ip\":\"%s\",\"mt5_account\":\"%I64d\",\"ea_version\":\"%s\",\"symbol\":\"%s\"}",
      g_ip, AccountInfoInteger(ACCOUNT_LOGIN), EA_VERSION, _Symbol);
   int status = PostJson(SIGNAL_URL, payload, 5000, response);
   if(status != 200)
   {
      g_link_ok = false; g_feed_fresh = false;
      g_status = status == -1 ? "No connection: allow https://jenvu.com in WebRequest" : StringFormat("Jenvu not reachable (HTTP %d)", status);
      return;
   }
   if(!JsonTrue(response, "valid"))
   {
      g_link_ok = false; g_feed_fresh = false;
      string reason = JsonText(response, "reason");
      g_status = "Refused: " + (reason == "" ? "invalid response" : reason);
      return;
   }
   g_link_ok = true;
   g_plan = JsonText(response, "plan");
   g_feed_fresh = JsonTrue(response, "fresh");
   if(!JsonTrue(response, "has_signal")) { g_status = g_feed_fresh ? "ACTIVE - waiting for a Terminal trade" : "Terminal feed delayed - no new entries"; return; }

   double sigId = JsonNumber(response, "sig_id");
   string side = JsonText(response, "side");
   double entry = JsonNumber(response, "entry");
   double sl = JsonNumber(response, "sl");
   bool open = JsonTrue(response, "open");
   if(sigId <= 0 || entry <= 0 || sl <= 0 || (side != "BUY" && side != "SELL")) { g_status = "Feed unreadable - no new entries"; return; }

   double held = GvGet("HELD");
   if(CountOwned() > 0 && held > 0)
   {
      // A newer Terminal trade or a closed one ends ours; an older id is ignored.
      if(sigId > held || (sigId == held && !open))
      {
         string why = JsonText(response, "exit_reason");
         CloseOwned(sigId > held ? "new Terminal trade" : (why == "" ? "Terminal exit" : why));
      }
      else if(sigId == held)
      {
         double locked = JsonNumber(response, "locked_r");
         g_server_step = ServerStep(JsonTrue(response, "r1"), locked < 0 ? 0 : locked);
      }
   }
   if(CountOwned() == 0 && GvGet("CLOSE") < 1 && JsonTrue(response, "enter") && sigId > GvGet("LAST"))
      TryEnter(sigId, side == "BUY", entry, sl);

   if(CountOwned() > 0) g_status = "ACTIVE - in trade";
   else g_status = g_feed_fresh ? "ACTIVE - waiting for a Terminal trade" : "Terminal feed delayed - no new entries";
}

// Once a minute: balance/equity for Bot Usage on the website. The answer is not used for trading.
void SendReport(string event = "", string reason = "")
{
   if(!g_link_ok && event != "stop") return;
   if(StringLen(g_ip) < 7) return;
   g_last_report = TimeLocal();
   double lots = 0.0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(m_position.SelectByIndex(i) && m_position.Magic() == InpMagic && m_position.Symbol() == _Symbol) lots += m_position.Volume();
   string effective = event;
   if(effective == "" && !g_report_started) effective = "start";
   string payload = StringFormat("{\"ip\":\"%s\",\"mt5_account\":\"%I64d\",\"symbol\":\"%s\",\"balance\":%.2f,\"equity\":%.2f,\"today_profit\":0,\"trades_today\":0,\"open_trades\":%d,\"open_lots\":%.8f,\"target_hit\":false,\"event\":\"%s\",\"reason\":\"%s\",\"ea_version\":\"%s\"}",
      g_ip, AccountInfoInteger(ACCOUNT_LOGIN), _Symbol, AccountInfoDouble(ACCOUNT_BALANCE), AccountInfoDouble(ACCOUNT_EQUITY),
      CountOwned(), lots, effective, reason, EA_VERSION);
   string response;
   if(PostJson(REPORT_URL, payload, 3000, response) == 200 && JsonTrue(response, "valid")) g_report_started = effective != "stop";
}

void DrawHud()
{
   string held = GvGet("HELD") > 0 ? StringFormat("Trade #%.0f | step %d | 70%% booked: %s", GvGet("HELD"), (int)GvGet("STEP"), GvGet("R1") > 0 ? "yes" : "no") : "No open copier trade";
   Comment(StringFormat("Jenvu Terminal Copier v%s  |  Gold 30M\nStatus: %s\nPlan: %s  |  Lots: %.2f\n%s\nLast: %s",
      EA_VERSION, g_status, g_plan == "" ? "-" : g_plan, NormalLots(InpLots), held, g_last_action));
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
      case REASON_CLOSE: return "terminalclose";
   }
   return "other";
}

int OnInit()
{
   if(!IsGoldSymbol(_Symbol))
   {
      Alert("Jenvu Terminal Copier: attach to the Gold (XAUUSD) chart only.");
      return INIT_FAILED;
   }
   g_ip = MyIP;
   StringTrimLeft(g_ip);
   StringTrimRight(g_ip);
   m_trade.SetExpertMagicNumber(InpMagic);
   m_trade.SetDeviationInPoints(MAX_SLIPPAGE_POINTS);
   m_trade.SetTypeFillingBySymbol(_Symbol);
   if(!EventSetTimer(1)) return INIT_FAILED;
   g_ready = true;
   PollSignal();
   if(!g_link_ok) Alert("Jenvu Terminal Copier: ", g_status, ". New entries are off; an open copier trade keeps its stop.");
   SendReport("start");
   DrawHud();
   return INIT_SUCCEEDED;
}

void OnDeinit(const int reason)
{
   if(g_ready) SendReport("stop", StopReason(reason));
   g_ready = false;
   EventKillTimer();
   Comment("");
}

void OnTick()
{
   if(!g_ready) return;
   ManagePosition();
}

void OnTimer()
{
   if(!g_ready) return;
   datetime now = TimeLocal();
   if(now - g_last_poll >= POLL_SECONDS) PollSignal();
   ManagePosition();
   if(now - g_last_report >= REPORT_SECONDS) SendReport();
   DrawHud();
}
