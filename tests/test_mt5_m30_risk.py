"""Native tests of actual M30 stop/time helpers; no broker execution is asserted."""
import pathlib, subprocess, tempfile, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
class M30Risk(unittest.TestCase):
 def test_actual_trail_and_utc_time_boundaries(self):
  ea=(ROOT/'resources/mt5/Jenvu M30 EA.mq5').read_text()
  header=(ROOT/'resources/mt5/Jenvu M30 Engine.mqh').read_text()
  timing=ea[ea.index('bool NewYorkDST'):ea.index('// Missing calendar')]
  cpp='''#include <cassert>
#include <cmath>
#include <algorithm>
#include <ctime>
using namespace std; using datetime=long;
template<class A,class B> auto MathMax(A a,B b){return max((double)a,(double)b);}
template<class A,class B> auto MathMin(A a,B b){return min((double)a,(double)b);}
double MathAbs(double a){return abs(a);} double MathFloor(double a){return floor(a);}
struct MqlDateTime{int year=0,mon=0,day=0,hour=0,min=0,sec=0,day_of_week=0;};
void ZeroMemory(MqlDateTime &d){d=MqlDateTime();}
long StructToTime(MqlDateTime d){tm a={};a.tm_year=d.year-1900;a.tm_mon=d.mon-1;a.tm_mday=d.day;a.tm_hour=d.hour;a.tm_min=d.min;a.tm_sec=d.sec;return timegm(&a);}
void TimeToStruct(long t,MqlDateTime &d){tm *a=gmtime(&t);d.year=a->tm_year+1900;d.mon=a->tm_mon+1;d.day=a->tm_mday;d.hour=a->tm_hour;d.min=a->tm_min;d.sec=a->tm_sec;d.day_of_week=a->tm_wday;}
'''+header+timing+'''
int main(){
for(int r=1;r<=10;r++){
 assert(M30TrailingStop(true,100,90,100+r*10,90)==100+(r-1)*10);
 assert(M30TrailingStop(false,100,110,100-r*10,110)==100-(r-1)*10);
}
assert(M30TrailingStop(true,100,90,111,120)==120); // bounce cannot loosen
assert(M30TrailingStop(false,100,110,89,80)==80);
MqlDateTime d;d.year=2026;d.mon=12;d.day=30;
// PKT midnight = prior day 19 UTC; 6AM = 1 UTC; noon = 7 UTC; 3PM = 10 UTC.
d.hour=0;assert(SessionPaused(StructToTime(d)));d.hour=1;assert(!SessionPaused(StructToTime(d)));
d.hour=7;assert(SessionPaused(StructToTime(d)));d.hour=10;assert(!SessionPaused(StructToTime(d)));
d.mon=12;d.day=27;d.hour=22;assert(WeeklyPaused(StructToTime(d)));d.day=28;d.hour=0;assert(!WeeklyPaused(StructToTime(d)));
d.mon=6;d.day=28;d.hour=21;assert(WeeklyPaused(StructToTime(d)));d.hour=23;assert(!WeeklyPaused(StructToTime(d)));
d.mon=3;d.day=8;d.hour=6;assert(!NewYorkDST(StructToTime(d)));d.hour=7;assert(NewYorkDST(StructToTime(d)));
d.mon=11;d.day=1;d.hour=5;assert(NewYorkDST(StructToTime(d)));d.hour=6;assert(!NewYorkDST(StructToTime(d)));
}
'''
  with tempfile.TemporaryDirectory() as tmp:
   path=pathlib.Path(tmp);(path/'risk.cpp').write_text(cpp)
   subprocess.run(['g++','-std=c++17',str(path/'risk.cpp'),'-o',str(path/'risk')],check=True)
   subprocess.run([str(path/'risk')],check=True)
if __name__=='__main__':unittest.main()
