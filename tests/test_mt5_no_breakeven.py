"""v7.24 source/native regressions, not MetaEditor compilation or MT5 testing."""
import pathlib
import re
import shutil
import subprocess
import tempfile
import unittest

SOURCE = pathlib.Path(__file__).resolve().parents[1] / "resources/mt5/Jenvu EA.mq5"


class NoBreakeven(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = SOURCE.read_text()

    def constant(self, name):
        match = re.search(r"^#define\s+" + name + r"\s+([\d.]+)", self.source, re.M)
        self.assertIsNotNone(match, name)
        return float(match.group(1))

    def test_no_early_five_pip_breakeven(self):
        for token in ("ManageBreakeven", "BREAKEVEN_", "g_breakeven_applied", "5.0 pips"):
            self.assertNotIn(token, self.source)

    def test_milestone_guard_levels(self):
        self.assertEqual(self.constant("STEP1_LOCK_PIPS"), 0.5)
        self.assertEqual(self.constant("STEP2_LOCK_PIPS"), 8.0)
        g = self.source[self.source.index("void ManageProfitGuard()"):]
        g = g[:g.index("//+---")]
        self.assertIn("!IsTicketOpen(g_ticket_order1)) || pips >= TP1_PIPS", g)
        self.assertIn("!IsTicketOpen(g_ticket_order2)) || pips >= TP2_PIPS", g)
        self.assertIn("LockPositionsAt(STEP1_LOCK_PIPS)", g)
        self.assertIn("LockPositionsAt(STEP2_LOCK_PIPS)", g)
        self.assertIn("ManageProfitGuard();\n   CheckClusterClosedState();", self.source)

    def test_guard_never_loosens_and_checks_stops_level(self):
        f = self.source[self.source.index("bool LockPositionsAt("):self.source.index("double BestClusterPips()")]
        self.assertIn("sl >= newSL) continue;", f)
        self.assertIn("sl <= newSL) continue;", f)
        self.assertIn("SYMBOL_TRADE_STOPS_LEVEL", f)
        self.assertIn("InpMagic", f)

    def test_flags_reset_per_cluster(self):
        self.assertEqual(self.source.count("g_step2_lock_applied = false;"), 3)

    def test_three_order_targets_preserved(self):
        self.assertEqual(self.constant("CLUSTER_ORDERS_COUNT"), 3)
        self.assertEqual([self.constant(n) for n in ("TP1_PIPS", "TP2_PIPS", "TP3_PIPS")],
                         [8, 14, 20])
        for side in ("Buy", "Sell"):
            for tp in ("tp1", "tp2", "tp3"):
                self.assertRegex(self.source, rf"m_trade\.{side}\(lotPerOrder, _Symbol, (ask|bid), slPrice, {tp},")

    def test_two_strikes_preserved(self):
        self.assertEqual(self.constant("MAX_CONSECUTIVE_LOSSES"), 2)
        self.assertIn("g_consecutive_losses >= MAX_CONSECUTIVE_LOSSES", self.source)

    def test_daily_floor_preserved(self):
        self.assertEqual(self.constant("HARD_DAILY_LOSS_PCT"), 4)
        self.assertIn("if(totalDayNet <= -maxDailyLoss)", self.source)

    def test_cooldown_preserved(self):
        self.assertEqual(self.constant("COOLDOWN_MINUTES"), 30)
        self.assertIn("(TimeCurrent() - g_last_cluster_close) < (COOLDOWN_MINUTES * 60)", self.source)

    def test_friday_flat_preserved(self):
        self.assertIn("dtGMT.day_of_week == 5 && dtGMT.hour >= 18", self.source)
        self.assertIn('CloseAllPositions("Friday 18:00 UTC Weekend Flat")', self.source)

    def test_news_shield_preserved(self):
        self.assertEqual(self.constant("NEWS_BEFORE_MINUTES"), 45)
        self.assertEqual(self.constant("NEWS_AFTER_MINUTES"), 30)
        self.assertIn("if(IsNewsBlackoutTime())", self.source)

    def test_actual_structural_sl_minimum_maximum_and_buffer(self):
        start = self.source.index("double CalculateStructuralSL(")
        end = self.source.index("//+------------------------------------------------------------------+", start)
        function = self.source[start:end].replace("MqlRates rates[];", "MqlRates rates[15];")
        defines = "\n".join(re.findall(r"^#define (?:STRUCTURAL_SL_BUFFER_PIPS|MIN_SL_PIPS|MAX_SL_PIPS)\s+.*", self.source, re.M))
        cpp = r'''
#include <cmath>
#include <cassert>
#include <algorithm>
#define SYMBOL_POINT 0
#define SYMBOL_DIGITS 1
#define PERIOD_M15 15
const char* _Symbol = "EURUSD";
struct MqlRates { double high, low; };
double lowValue, highValue;
double SymbolInfoDouble(const char*, int) { return 0.00001; }
long SymbolInfoInteger(const char*, int) { return 5; }
void ArraySetAsSeries(MqlRates*, bool) {}
int CopyRates(const char*, int, int shift, int count, MqlRates* rates) {
  assert(shift == 1 && count == 15);
  for(int i=0;i<count;i++) rates[i] = {highValue, lowValue};
  return count;
}
double NormalizeDouble(double v, int n) { double f = std::pow(10., n); return std::round(v*f)/f; }
'''
        cpp += defines + "\n" + function + r'''
int main() {
  lowValue=1.0999; highValue=1.1001;
  assert(std::abs(CalculateStructuralSL(1,1.1)-1.0992)<1e-9);
  assert(std::abs(CalculateStructuralSL(-1,1.1)-1.1008)<1e-9);
  lowValue=1.0991; highValue=1.1009;
  assert(std::abs(CalculateStructuralSL(1,1.1)-1.0989)<1e-9);
  assert(std::abs(CalculateStructuralSL(-1,1.1)-1.1011)<1e-9);
  lowValue=1.0989; highValue=1.1011;
  assert(CalculateStructuralSL(1,1.1)==0);
  assert(CalculateStructuralSL(-1,1.1)==0);
}
'''
        compiler = shutil.which("g++") or shutil.which("clang++")
        self.assertIsNotNone(compiler)
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            path = root / "structural.cpp"
            path.write_text(cpp)
            binary = root / "structural"
            subprocess.run([compiler, "-std=c++17", str(path), "-o", str(binary)], check=True)
            subprocess.run([str(binary)], check=True)


if __name__ == "__main__":
    unittest.main()