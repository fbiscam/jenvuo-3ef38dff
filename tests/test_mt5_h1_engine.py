"""v8.00 H1 swing engine: the EA's actual MQL predicates compiled natively.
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
  for(int i=0;i<b.n;i++){b.o[i]=rows[i][0];b.h[i]=rows[i][1];b.l[i]=rows[i][2];b.c[i]=rows[i][3];} return b; }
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
  assert(ShouldExitOnSwing(true,1)); assert(!ShouldExitOnSwing(true,-1));
  assert(ShouldExitOnSwing(false,-1)); assert(!ShouldExitOnSwing(false,1));
  assert(!IsWeekendBlock(5,19)); assert(IsWeekendBlock(5,20)); assert(IsWeekendBlock(6,10));
  assert(IsWeekendBlock(0,21)); assert(!IsWeekendBlock(0,22)); assert(!IsWeekendBlock(1,0));
  assert(!DailyLossHit(-112.49,2500)); assert(DailyLossHit(-112.5,2500));
  assert(near(DailyTargetUsd(2,2500),50)); assert(near(DailyTargetUsd(4,2500),100));
  assert(near(DailyTargetUsd(6,2500),150)); assert(near(DailyTargetUsd(0,9999),10));
  assert(SwingDeepEnough(1.2,1.0)); assert(!SwingDeepEnough(1.19,1.0)); assert(!SwingDeepEnough(5,0));
  assert(IsReportDue(100,0)); assert(!IsReportDue(159,100)); assert(IsReportDue(160,100));
  assert(CanUseCachedLicense(1000,900,true)); assert(!CanUseCachedLicense(1000,900,false));
  assert(!CanUseCachedLicense(900+86400,900,true));
  return 0; }
'''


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
        cpp.write_text("#include <cassert>\n#include <cmath>\n#include <vector>\n#include <array>\n#include <algorithm>\n"
                       "#define PERIOD_H1 16385\n"
                       "double MathMax(double a,double b){return std::max(a,b);}\n"
                       "double MathMin(double a,double b){return std::min(a,b);}\n"
                       "double MathAbs(double a){return std::fabs(a);}\n"
                       "double MathFloor(double a){return std::floor(a);}\n" + pure + CHECKS)
        binary = root / "engine"
        subprocess.run([compiler, "-std=c++17", str(cpp), "-o", str(binary)], check=True)
        cls.binary = binary

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()

    def test_actual_predicates(self):
        subprocess.run([str(self.binary)], check=True)

    def test_only_two_inputs(self):
        self.assertEqual(re.findall(r"^input\s+\w+\s+(\w+)", self.source, re.M), ["MyIP", "InpMagic"])

    def test_license_needs_valid_and_known_plan(self):
        self.assertIn('res == 200 && JsonTrue(response, "valid") && knownPlan', self.source)

    def test_single_order_no_cluster_no_breakeven(self):
        for token in ("CLUSTER", "g_ticket_order", "Breakeven", "TP1_PIPS"):
            self.assertNotIn(token, self.source)
        self.assertEqual(self.source.count("m_trade.Buy("), 1)
        self.assertEqual(self.source.count("m_trade.Sell("), 1)

    def test_risk_and_guards(self):
        for line in ("#define RISK_PCT                 1.5", "#define DAILY_LOSS_PCT           4.5",
                     "#define MAX_CONSECUTIVE_LOSSES   2", "#define FRIDAY_FLAT_HOUR_UTC     20",
                     "#define NEWS_BEFORE_MINUTES      45", "#define NEWS_AFTER_MINUTES       30"):
            self.assertIn(line, self.source)

    def test_max_sl_clamp_skips_wide_setups(self):
        for v in ("g_max_sl = 0.0020;", "g_max_sl = 8.00;", "g_max_sl = 600.0;"):
            self.assertIn(v, self.source)
        body = self.source[self.source.index("double risk = MathAbs(entry - sl);"):]
        self.assertLess(body.index("risk > g_max_sl"), body.index("RiskLot("))

    def test_chart_gate_before_network(self):
        init = self.source[self.source.index("int OnInit()"):]
        self.assertLess(init.index("SymbolKind(_Symbol)"), init.index("CheckLicenseAndUpdatePlan()"))
        self.assertLess(init.index("IsAllowedChartTimeframe"), init.index("CheckLicenseAndUpdatePlan()"))


if __name__ == "__main__":
    unittest.main()
