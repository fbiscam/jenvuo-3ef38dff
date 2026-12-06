"""Actual MQL license request function with native network mocks, not an MT5 runtime test."""
import pathlib
import shutil
import subprocess
import tempfile
import unittest

SOURCE = pathlib.Path(__file__).resolve().parents[1] / 'resources/mt5/Jenvu EA.mq5'
MOCKS = r'''
#include <cassert>
#include <cmath>
#include <algorithm>
#include <vector>
#include <array>
#include <string>
using string=std::string; using datetime=long;
#define PERIOD_H1 16385
#define WHOLE_ARRAY -1
#define CP_UTF8 65001
#define EA_VERSION "8.10"
double MathMax(double a,double b){return std::max(a,b);} double MathMin(double a,double b){return std::min(a,b);}
double MathAbs(double a){return std::fabs(a);} double MathFloor(double a){return std::floor(a);}
'''
NETWORK = r'''
string MyIP=" 203.0.113.25 \r\n",g_registered_ip,g_license_plan;
bool g_license_verified=false,g_license_pending=false;
long g_last_license_attempt=0,g_last_license_check=0;
string _Symbol="BTCUSDm"; const int ACCOUNT_LOGIN=1;
long TimeGMT(){return 1000;} long AccountInfoInteger(int){return 12345678;}
void StringTrimLeft(string&s){s.erase(0,s.find_first_not_of(" \r\n\t"));}
void StringTrimRight(string&s){auto p=s.find_last_not_of(" \r\n\t");if(p==string::npos)s.clear();else s.erase(p+1);}
int StringLen(string s){return s.size();}
string StringFormat(const char*,string ip,long,string,string){return ip;}
string StringFormat(const char*,string plan,double){return plan;}
int StringToCharArray(string s,std::vector<char>&p,int,int,int){p.assign(s.begin(),s.end());p.push_back(0);return p.size();}
template<class T>void ArrayResize(std::vector<T>&a,int n){a.resize(n);}
string CharArrayToString(std::vector<char>&v,int,int,int){return string(v.begin(),v.end());}
string CompactJson(string s){return s;}
bool JsonTrue(string s,string k){return s=="valid"&&k=="valid";}
string JsonText(string s,string k){if(k=="plan"&&s=="valid")return "pro";if(k=="reason"&&s!="valid")return s;return "";}
double JsonNumber(string,string){return 1;}
double g_daily_target_pct=1;
bool ApplyPlanTarget(string s){return s=="valid";}
template<class...T>void Print(T...){}
static std::vector<int> codes;static std::vector<string> bodies;static std::vector<int> errors;
static int calls=0,error=0,sleeps=0;static string sent;
void ResetLastError(){error=0;}int GetLastError(){return error;}void Sleep(int){sleeps++;}
int WebRequest(string,string,string,int timeout,std::vector<char>&post,std::vector<char>&result,string&){
 assert(timeout==6000);sent=string(post.begin(),post.end());
 int i=calls++;assert(i<(int)codes.size());error=errors[i];result.assign(bodies[i].begin(),bodies[i].end());return codes[i];
}
'''
CHECKS = r'''
int main(int argc,char**argv){assert(argc==2);string rule=argv[1];
 if(rule=="trim_retry"){codes={-1,200};bodies={"","valid"};errors={5202,0};}
 else if(rule=="refusal"){codes={200};bodies={"not_registered"};errors={0};}
 else if(rule=="pending"){codes={503,503};bodies={"server_error","server_error"};errors={0,0};}
 else if(rule=="permission"){codes={-1};bodies={""};errors={4014};}
 else if(rule=="force"){g_last_license_attempt=999;codes={200};bodies={"valid"};errors={0};}
 else if(rule=="cooldown"){g_last_license_attempt=999;g_license_pending=true;}
 else if(rule=="cached"){g_last_license_check=900;codes={503,503};bodies={"server_error","server_error"};errors={0,0};}
 else if(rule=="cached_refusal"){g_last_license_check=900;codes={200};bodies={"not_registered"};errors={0};}
 else assert(false);
 CheckLicenseAndUpdatePlan(rule=="force");
 if(rule=="trim_retry")assert(calls==2&&sleeps==1&&sent=="203.0.113.25"&&g_license_verified&&!g_license_pending);
 if(rule=="refusal"||rule=="cached_refusal")assert(calls==1&&!g_license_verified&&!g_license_pending&&g_last_license_check==0);
 if(rule=="pending")assert(calls==2&&!g_license_verified&&g_license_pending);
 if(rule=="permission")assert(calls==1&&!g_license_verified&&!g_license_pending);
 if(rule=="force")assert(calls==1&&g_license_verified);
 if(rule=="cooldown")assert(calls==0&&g_license_pending);
 if(rule=="cached")assert(calls==2&&g_license_verified);
 return 0;}
'''
class LicenseAttach(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source=SOURCE.read_text()
        pure=source[source.index('//--- INTERNAL CONSTANTS'):source.index('// END PURE PREDICATES')]
        body=source[source.index('void CheckLicenseAndUpdatePlan('):source.index('// Live account telemetry')]
        body=body.replace('char post[], result[];', 'std::vector<char> post, result;')
        cls.temp=tempfile.TemporaryDirectory()
        cpp=pathlib.Path(cls.temp.name)/'license.cpp'
        cpp.write_text(MOCKS+pure+NETWORK+body+CHECKS)
        cls.binary=pathlib.Path(cls.temp.name)/'license'
        compiler=shutil.which('g++') or shutil.which('clang++')
        if not compiler: raise RuntimeError('Native compiler missing')
        subprocess.run([compiler,'-std=c++17',str(cpp),'-o',str(cls.binary)],check=True)
    @classmethod
    def tearDownClass(cls):cls.temp.cleanup()

def run_rule(rule):
    def check(self):subprocess.run([str(self.binary),rule],check=True)
    return check
for rule in ('trim_retry','refusal','pending','permission','force','cooldown','cached','cached_refusal'):
    setattr(LicenseAttach,'test_'+rule,run_rule(rule))
