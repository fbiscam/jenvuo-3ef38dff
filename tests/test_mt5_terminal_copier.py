"""Run the actual receiver MQL volume/stop functions in native broker mocks.
This is not MetaEditor compilation or a real MT5 execution/backtest.
"""
import pathlib
import subprocess
import tempfile
import unittest

SOURCE = pathlib.Path(__file__).resolve().parents[1] / 'resources/mt5/Jenvu Terminal Copier.mq5'

def function(name):
    text = SOURCE.read_text()
    start = text.index('double ' + name + '(')
    brace = text.index('{', start)
    depth = 1
    end = brace + 1
    while depth:
        depth += (text[end] == '{') - (text[end] == '}')
        end += 1
    return text[start:end]

class CopierBrokerRules(unittest.TestCase):
    def test_actual_lot_partial_and_stop_functions(self):
        stubs = r'''
#include <cassert>
#include <cmath>
#include <algorithm>
#include <string>
using string=std::string;
const string _Symbol="XAUUSD";
const int SYMBOL_VOLUME_MIN=1,SYMBOL_VOLUME_STEP=2,SYMBOL_VOLUME_MAX=3,SYMBOL_TRADE_TICK_SIZE=4,SYMBOL_DIGITS=5,ACCOUNT_BALANCE=6;
double minimum=.01,step=.01,maximum=10,tick=.01,balance=2500,FixedLot=0;
double SymbolInfoDouble(string,int f){return f==1?minimum:f==2?step:f==3?maximum:tick;}
long SymbolInfoInteger(string,int){return 2;}
double AccountInfoDouble(int){return balance;}
double MathFloor(double n){return std::floor(n);}
double MathCeil(double n){return std::ceil(n);}
double MathMin(double a,double b){return std::min(a,b);}
double NormalizeDouble(double n,int digits){double p=std::pow(10,digits);return std::round(n*p)/p;}
void eq(double a,double b){assert(std::abs(a-b)<1e-8);}
'''
        main = r'''
int main(){
 eq(Lot(),.05);balance=5000;eq(Lot(),.10);balance=1000;eq(Lot(),.02);
 balance=499;eq(Lot(),0);balance=2500;FixedLot=.03;eq(Lot(),.03);
 FixedLot=0;balance=100000;maximum=1;eq(Lot(),1);
 eq(Partial(.05),.03);eq(Partial(.10),.07);eq(Partial(.01),0);
 minimum=.1;step=.1;eq(Partial(.1),0);eq(Partial(.3),.2);
 eq(RoundStop(3572.359,true),3572.35);eq(RoundStop(3572.351,false),3572.36);
 tick=0;eq(RoundStop(100,true),0);
}
'''
        with tempfile.TemporaryDirectory() as path:
            path = pathlib.Path(path)
            source = path / 'check.cpp'
            source.write_text(stubs + '\n'.join(function(n) for n in ['Volume','Lot','Partial','RoundStop']) + main)
            binary = path / 'check'
            subprocess.run(['g++','-std=c++17',str(source),'-o',str(binary)],check=True,capture_output=True,text=True)
            subprocess.run([str(binary)],check=True)

if __name__ == '__main__':
    unittest.main()
