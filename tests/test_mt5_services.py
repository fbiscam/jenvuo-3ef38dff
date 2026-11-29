"""Native checks of actual v7.21 MQL predicates, NOT an MT5 compile/backtest."""
import pathlib
import re
import shutil
import subprocess
import tempfile
import unittest

SOURCE = pathlib.Path(__file__).resolve().parents[1] / "resources/mt5/Jenvu EA.mq5"


class Mt5ServicePredicates(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source = SOURCE.read_text()
        functions = []
        for name in ("IsAllowedChartTimeframe", "IsReportDue", "CanUseCachedLicense"):
            match = re.search(r"bool " + name + r"\([^)]*\)\s*\{[^}]*\}", source)
            if match is None:
                raise AssertionError(f"Missing actual MQL predicate: {name}")
            functions.append(match.group(0))
        cls.temp = tempfile.TemporaryDirectory()
        root = pathlib.Path(cls.temp.name)
        cpp = root / "predicates.cpp"
        cpp.write_text("#include <cstdlib>\n#include <iostream>\n#define PERIOD_M15 15\n" +
                       "\n".join(functions) + r'''
int main(int argc, char** argv) {
  if(argc < 3) return 2;
  int op = std::atoi(argv[1]);
  if(op == 1) std::cout << IsAllowedChartTimeframe(std::atoi(argv[2]));
  if(op == 2 && argc == 4) std::cout << IsReportDue(std::atol(argv[2]), std::atol(argv[3]));
  if(op == 3 && argc == 5) std::cout << CanUseCachedLicense(std::atol(argv[2]), std::atol(argv[3]), std::atoi(argv[4]));
}
''')
        compiler = shutil.which("g++") or shutil.which("clang++")
        if compiler is None:
            raise RuntimeError("Native C++ compiler unavailable")
        cls.binary = root / "predicates"
        subprocess.run([compiler, "-std=c++17", "-Wall", "-Wextra", "-Werror", str(cpp), "-o", str(cls.binary)], check=True)

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()

    def run_predicate(self, *args):
        return subprocess.check_output([str(self.binary), *map(str, args)], text=True) == "1"

    def test_only_m15_allowed(self):
        self.assertTrue(self.run_predicate(1, 15))
        for timeframe in (1, 5, 30, 16385, 16388, 16408):
            self.assertFalse(self.run_predicate(1, timeframe))

    def test_reports_every_60_seconds(self):
        self.assertTrue(self.run_predicate(2, 1000, 0))
        self.assertFalse(self.run_predicate(2, 1059, 1000))
        self.assertTrue(self.run_predicate(2, 1060, 1000))

    def test_verified_outage_grace_ends_at_24_hours(self):
        self.assertTrue(self.run_predicate(3, 87399, 1000, 1))
        self.assertFalse(self.run_predicate(3, 87400, 1000, 1))
        self.assertFalse(self.run_predicate(3, 1000, 0, 1))

    def test_explicit_refusal_never_uses_cache(self):
        self.assertFalse(self.run_predicate(3, 1100, 1000, 0))
        self.assertFalse(self.run_predicate(3, 900, 1000, 1))


if __name__ == "__main__":
    unittest.main()