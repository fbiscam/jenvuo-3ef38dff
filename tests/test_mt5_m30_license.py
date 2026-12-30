"""Native network-mock checks of the actual M30 license function, not live licensing."""
import importlib.util, pathlib, subprocess, tempfile, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('h1_license',ROOT/'tests/test_mt5_license_attach.py')
h1=importlib.util.module_from_spec(spec);spec.loader.exec_module(h1)
def function(source,name):
 start=source.index(name);start=source.rfind('\n',0,start)+1;brace=source.index('{',start);depth=1;end=brace+1
 while depth:
  depth+=(source[end]=='{')-(source[end]=='}');end+=1
 return source[start:end]+'\n'
class M30License(unittest.TestCase):
 def test_reused_license_refusal_and_outage_rules(self):
  source=(ROOT/'resources/mt5/Jenvu M30 EA.mq5').read_text()
  pure=''.join(function(source,name) for name in ['IsKnownPlan(', 'ValidPlanTarget(', 'IsReportDue(', 'LicenseAttemptDue(', 'RetryLicenseRequest(', 'CanUseCachedLicense('])
  body=function(source,'CheckLicenseAndUpdatePlan(').replace('char post[], result[];','std::vector<char> post, result;')
  cpp=h1.MOCKS.replace('#define EA_VERSION "8.10"','#define EA_VERSION "m30-1.00"')+pure+h1.NETWORK+body+h1.CHECKS
  with tempfile.TemporaryDirectory() as tmp:
   path=pathlib.Path(tmp);(path/'license.cpp').write_text(cpp)
   subprocess.run(['g++','-std=c++17',str(path/'license.cpp'),'-o',str(path/'license')],check=True)
   for case in ['trim_retry','refusal','pending','permission','force','cooldown','cached','cached_refusal']:subprocess.run([str(path/'license'),case],check=True)
if __name__=='__main__':unittest.main()
