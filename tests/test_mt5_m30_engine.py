"""Compile actual pure MQL engine with C++ builtins; compare to current TS modules.
Not an MT5 compile, execution backtest, feed-parity claim or profitability test.
"""
import json, subprocess, tempfile, pathlib, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
class M30Parity(unittest.TestCase):
 def test_terminal_closed_prefix_parity(self):
  fixtures=json.loads(subprocess.check_output(['bun','scripts/mt5/m30-parity-fixtures.ts'],cwd=ROOT,text=True))
  header=(ROOT/'resources/mt5/Jenvu M30 Engine.mqh').read_text()
  cpp='''#include <iostream>
#include <cmath>
#include <algorithm>
using namespace std;
template<class A,class B> auto MathMax(A a,B b){return max((double)a,(double)b);}
template<class A,class B> auto MathMin(A a,B b){return min((double)a,(double)b);}
double MathAbs(double a){return abs(a);} double MathFloor(double a){return floor(a);}
'''+header+'''
int main(){int count;cin>>count;while(count--){M30Bars w;cin>>w.n;for(int i=0;i<w.n;i++)cin>>w.b[i].t>>w.b[i].o>>w.b[i].h>>w.b[i].l>>w.b[i].c;
M30Pivots p;M30Anchors a;M30Signals(w,p,a);cout<<p.n<<" ";for(int i=0;i<p.n;i++)cout<<p.p[i].i<<" "<<p.p[i].high<<" "<<p.p[i].label<<" ";
cout<<a.n<<" ";for(int i=0;i<a.n;i++)cout<<a.a[i].i<<" "<<a.a[i].confirmed<<" "<<a.a[i].high<<" ";
for(int i=0;i<w.n;i++)cout<<M30Spike(w,i)<<" ";
M30Trade t=M30Baseline(w,a);cout<<t.exists<<" ";if(t.exists)cout<<t.pivot<<" "<<t.entryI<<" "<<t.buy;cout<<"\\n";}}
'''
  with tempfile.TemporaryDirectory() as d:
   path=pathlib.Path(d);(path/'engine.cpp').write_text(cpp)
   subprocess.run(['g++','-std=c++17','-O1',str(path/'engine.cpp'),'-o',str(path/'engine')],check=True)
   data=str(len(fixtures))+'\n'
   for f in fixtures:
    data+=str(len(f['bars']))+'\n'
    for b in f['bars']:data+=' '.join(str(b[k]/1000 if k=='t' else b[k]) for k in ['t','o','h','l','c'])+'\n'
   # integer timestamps, not floating-point strings.
   data=data.replace('.0 ', ' ')
   result=subprocess.check_output([str(path/'engine')],input=data,text=True)
  anchor_count=0
  for k,(f,line) in enumerate(zip(fixtures,result.splitlines())):
   values=list(map(int,line.split()));n=values.pop(0);p=[values[i:i+3] for i in range(0,n*3,3)];values=values[n*3:]
   n=values.pop(0);a=[values[i:i+3] for i in range(0,n*3,3)];values=values[n*3:]
   self.assertEqual(p,f['shown'],f'shown fixture {k}')
   self.assertEqual(a,f['anchors'],f'anchors fixture {k}')
   self.assertEqual(values[:len(f['bars'])],f['spikes'],f'spike fixture {k}')
   selected=values[len(f['bars']):]
   self.assertEqual(selected[1:] if selected[0] else [],f['selected'],f'baseline selection fixture {k}')
   anchor_count+=n
  self.assertGreater(anchor_count,20)
  print(f'{len(fixtures)} closed-prefix fixtures, {anchor_count} anchors match Terminal TS')
if __name__=='__main__':unittest.main()
