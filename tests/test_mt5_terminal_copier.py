"""Run the actual receiver MQL volume/stop functions in native broker mocks.
This is not MetaEditor compilation or a real MT5 execution/backtest.
"""
import re
import pathlib
import subprocess
import tempfile
import unittest

SOURCE = pathlib.Path(__file__).resolve().parents[1] / 'resources/mt5/JX V4.09.mq5'

def function(name):
    text = SOURCE.read_text()
    start = re.search(r'(?:double|bool|string|void|int) '+name+r'\(',text).start()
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


    def test_actual_gold_symbol_and_audible_connection_errors(self):
        stubs = r"""
#include <cassert>
#include <cmath>
#include <string>
#include <vector>
#include <algorithm>
using string=std::string;using ushort=unsigned short;
const int CP_UTF8=1,WHOLE_ARRAY=-1;int code=200,error=0,sounds=0,alerts=0;string bodyText="{\"valid\":true}",status,lastWarning,BASE="https://jenvu.com/";
void StringToUpper(string &s){std::transform(s.begin(),s.end(),s.begin(),::toupper);}
int StringFind(string s,string part,int p=0){auto n=s.find(part,p);return n==string::npos?-1:n;}
int StringLen(string s){return s.size();}ushort StringGetCharacter(string s,int i){return s.at(i);}
string StringSubstr(string s,int i,int n){return s.substr(i,n);}
void StringToCharArray(string s,std::vector<char>&v,int,int,int){v.assign(s.begin(),s.end());v.push_back(0);}
int ArraySize(std::vector<char> v){return v.size();}void ArrayResize(std::vector<char>&v,int n){v.resize(n);}
void ResetLastError(){}int GetLastError(){return error;}
int WebRequest(string,string,string,int,std::vector<char>,std::vector<char>&r,string&){r.assign(bodyText.begin(),bodyText.end());return code;}
string CharArrayToString(std::vector<char> v,int,int,int){return string(v.begin(),v.end());}
template<typename... T>void Comment(T...){ }template<typename... T>void Print(T...){ }
template<typename... T>void Alert(T...){alerts++;}bool PlaySound(string){sounds++;return true;}
"""
        main = r"""
int main(){
 assert(GoldSymbol("XAUUSD"));assert(GoldSymbol("XAUUSDm"));assert(GoldSymbol("GOLD.pro"));assert(!GoldSymbol("EURUSD"));assert(!GoldSymbol("BTCUSD"));assert(!GoldSymbol("XAUUSD!"));
 string response;assert(Post("state","{}",response));
 code=-1;error=4014;assert(!Post("state","{}",response));assert(status.find("Tools -> Options -> Expert Advisors")!=string::npos);assert(status.find("https://jenvu.com")!=string::npos);assert(sounds==1&&alerts==1);
 assert(!Post("state","{}",response));assert(sounds==1&&alerts==1);
 code=403;error=0;assert(!Post("state","{}",response));assert(status.find("IP or license verification failed")!=string::npos);assert(sounds==2&&alerts==2);
 code=503;assert(!Post("state","{}",response));assert(status.find("will retry")!=string::npos);assert(sounds==3&&alerts==3);
}
"""
        functions = '\n'.join(function(n) for n in ['Warn','GoldSymbol','Value','Post']).replace('char body[],result[];','std::vector<char> body,result;')
        with tempfile.TemporaryDirectory() as path:
            path=pathlib.Path(path);source=path/'errors.cpp';binary=path/'errors'
            source.write_text(stubs+functions+main)
            subprocess.run(['g++','-std=c++17',str(source),'-o',str(binary)],check=True,capture_output=True,text=True)
            subprocess.run([str(binary)],check=True)

if __name__ == '__main__':
    unittest.main()
