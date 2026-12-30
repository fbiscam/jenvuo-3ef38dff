// Local closed-candle port of Terminal live-swings/confirmation-30m/ea-reaction.
// Fixed 400-bar window, chronological UTC timestamps. No license/network in predicates.
#define M30_WINDOW 400
struct M30Bar { long t; double o,h,l,c; };
struct M30Bars { M30Bar b[M30_WINDOW]; int n; };
struct M30Pivot { int i; long t; double price; bool high; int label; };
struct M30Pivots { M30Pivot p[800]; int n; };
struct M30Anchor { int i,confirmed; bool high,pa,sweep,blocked; };
struct M30Anchors { M30Anchor a[800]; int n; };
struct M30Reaction { int pa,sweep,r; double buyers; };

double M30TR(const M30Bars &w,int i) {
  double tr=w.b[i].h-w.b[i].l;
  if(i>0)tr=MathMax(tr,MathMax(MathAbs(w.b[i].h-w.b[i-1].c),MathAbs(w.b[i].l-w.b[i-1].c)));
  return tr;
}
double M30ATR(const M30Bars &w,int i) {
  double sum=0;int count=0;
  for(int k=MathMax(1,i-13);k<=i;k++){sum+=M30TR(w,k);count++;}
  return count>0?sum/count:0;
}
bool M30Spike(const M30Bars &w,int i) {
  if(i<15||w.b[i].t-w.b[i-1].t!=1800)return false;
  int start=MathMax(1,i-100);double atr=0;
  for(int k=start;k<i;k++)atr=k<start+14?atr+M30TR(w,k)/14:(atr*13+M30TR(w,k))/14;
  double range=w.b[i].h-w.b[i].l,body=MathAbs(w.b[i].c-w.b[i].o);
  return atr>0&&range>0&&(range>=2.2*atr||(range>=1.5*atr&&body+range*1e-12>=0.85*range));
}
M30Reaction M30React(const M30Bars &w,int i,bool high,bool displayed) {
  M30Reaction out;out.pa=0;out.sweep=0;out.r=0;out.buyers=50;
  if(i<10||i+1>=w.n)return out;
  M30Bar s=w.b[i],first=w.b[i+1];
  bool hi=first.h<s.h&&first.c<s.c,lo=first.l>s.l&&first.c>s.c;
  if(!displayed)for(int k=i-10;k<i;k++){if(w.b[k].h>s.h)hi=false;if(w.b[k].l<s.l)lo=false;}
  if(hi==lo||(high?!hi:!lo))return out;
  double atr=M30ATR(w,i),body=MathAbs(s.c-s.o),range=s.h-s.l;
  double wick=high?s.h-MathMax(s.o,s.c):MathMin(s.o,s.c)-s.l;
  double level=high?w.b[i-10].h:w.b[i-10].l,avg=0;
  for(int k=i-10;k<i;k++){level=high?MathMax(level,w.b[k].h):MathMin(level,w.b[k].l);avg+=w.b[k].h-w.b[k].l;}
  avg/=10;
  for(int r=1;r<=2;r++) {
    if(i+r>=w.n)return out;
    M30Bar current=w.b[i+r],previous=w.b[i+r-1];double buy=0,total=0;bool held=true;
    for(int k=i;k<=i+r;k++) {
      M30Bar q=w.b[k];double qr=q.h-q.l;if(qr>0){buy+=q.c-q.l;total+=qr;}
      if(k>i&&(high?q.h>=s.h:q.l<=s.l))return out;
      if(k>i&&(high?q.c>=level:q.c<=level))held=false;
    }
    double buyers=total>0?buy/total*100:50;int pa=0,sweep=0;
    if(i>=16&&(high?buyers<=45:buyers>=55)&&(high?current.c<s.c:current.c>s.c)) {
      if(r==1&&range>0&&wick>=2*body&&wick>=0.5*range)pa=1;
      else {
        bool engulf=high?(current.c<current.o&&current.c<MathMin(previous.o,previous.c)&&current.o>=MathMax(previous.o,previous.c)-0.1*atr)
          :(current.c>current.o&&current.c>MathMax(previous.o,previous.c)&&current.o<=MathMin(previous.o,previous.c)+0.1*atr);
        if(engulf&&MathAbs(current.c-current.o)>=MathAbs(previous.c-previous.o))pa=2;
        else if(high?current.c<s.l-0.3*atr:current.c>s.h+0.3*atr)pa=3;
      }
    }
    double clear=high?MathMin(s.o,s.c)-current.c:current.c-MathMax(s.o,s.c);
    if((high?s.h>level:s.l<level)&&(high?s.h-level:level-s.l)>=avg*0.1&&held&&clear>=avg*0.1&&MathAbs(current.c-current.o)>=avg*0.3) {
      bool inside=high?s.c<level:s.c>level;
      sweep=inside&&wick>=MathMax(body,avg*0.05)*1.5?2:1;
    }
    bool control=(high?100-buyers:buyers)>=60,directional=high?current.c<current.o:current.c>current.o;
    if(!control||!directional||MathAbs(current.c-current.o)<0.35*atr||clear<0.35*atr)pa=0;
    if(sweep!=2||!control||!directional||MathAbs(current.c-current.o)<0.35*atr||clear<0.35*atr)sweep=0;
    if(pa>0||sweep>0){out.pa=pa;out.sweep=sweep;out.r=r;out.buyers=buyers;return out;}
  }
  return out;
}
void M30Push(M30Pivots &p,const M30Bars &w,int i,bool high) {
  if(p.n>=800)return;
  p.p[p.n].i=i;p.p[p.n].t=w.b[i].t;p.p[p.n].price=high?w.b[i].h:w.b[i].l;p.p[p.n].high=high;p.p[p.n].label=0;p.n++;
}
bool M30Has(const M30Pivots &p,int i,bool high) {
  for(int k=0;k<p.n;k++)if(p.p[k].i==i&&p.p[k].high==high)return true;return false;
}
void M30Sort(M30Pivots &p) {
  for(int i=1;i<p.n;i++){M30Pivot q=p.p[i];int j=i-1;while(j>=0&&p.p[j].i>q.i){p.p[j+1]=p.p[j];j--;}p.p[j+1]=q;}
}
void M30Alternate(M30Pivots &p) {
  int n=0;for(int i=0;i<p.n;i++) {
    M30Pivot q=p.p[i];
    if(n>0&&p.p[n-1].high==q.high){if(q.high?q.price>=p.p[n-1].price:q.price<=p.p[n-1].price)p.p[n-1]=q;}
    else p.p[n++]=q;
  }p.n=n;
}
void M30Labels(M30Pivots &p) {
  double hi=0,lo=0;bool haveHi=false,haveLo=false;
  for(int i=0;i<p.n;i++) {M30Pivot q=p.p[i];
    if(q.high){p.p[i].label=!haveHi?0:q.price>hi?1:2;hi=q.price;haveHi=true;}
    else {p.p[i].label=!haveLo?0:q.price<lo?3:4;lo=q.price;haveLo=true;}
  }
}
void M30Fractals(const M30Bars &w,M30Pivots &p) {
  p.n=0;for(int i=10;i+10<w.n;i++) {
    bool hi=true,lo=true;
    for(int k=i-10;k<=i+10;k++){if(k==i)continue;
      if(w.b[k].h>w.b[i].h||(k>i&&w.b[k].h==w.b[i].h))hi=false;
      if(w.b[k].l<w.b[i].l||(k>i&&w.b[k].l==w.b[i].l))lo=false;
    }
    if(hi)M30Push(p,w,i,true);if(lo)M30Push(p,w,i,false);
  }M30Alternate(p);M30Labels(p);
}
void M30Confirm(const M30Bars &w,const M30Pivots &p,bool displayed,M30Anchors &anchors) {
  anchors.n=0;
  for(int k=0;k<p.n;k++) {
    M30Pivot q=p.p[k];if(q.i<10)continue;
    int opposite=-1;for(int j=0;j<p.n;j++){if(p.p[j].i>=q.i)continue;if(p.p[j].high!=q.high&&(opposite<0||p.p[j].i>=p.p[opposite].i))opposite=j;}
    if(opposite<0)continue;
    double depth=q.high?q.price-p.p[opposite].price:p.p[opposite].price-q.price;
    double atr=M30ATR(w,q.i);if(atr<=0||depth<atr*1.2)continue;
    M30Reaction pa=M30React(w,q.i,q.high,displayed),sw=M30React(w,q.i,q.high,false);
    bool paOk=pa.pa>0,swOk=sw.sweep==2;
    if(!paOk&&!swOk)continue;
    int r=paOk?pa.r:sw.r;if(r<1||q.i+r>=w.n)continue;
    int n=anchors.n++;anchors.a[n].i=q.i;anchors.a[n].confirmed=q.i+r;anchors.a[n].high=q.high;anchors.a[n].pa=paOk;anchors.a[n].sweep=swOk;anchors.a[n].blocked=false;
  }
}
void M30MergeAnchors(M30Anchors &a,const M30Anchors &b) {
  for(int i=0;i<b.n;i++){bool exists=false;for(int j=0;j<a.n;j++)if(a.a[j].i==b.a[i].i&&a.a[j].high==b.a[i].high)exists=true;
    if(!exists&&a.n<800)a.a[a.n++]=b.a[i];}
}
// Same closed-prefix selection as visibleLiveSwings, excluding display-only forming wicks.
void M30Visible(const M30Bars &w,M30Pivots &shown,M30Anchors &evidence) {
  M30Pivots confirmed,global,local,candidates,live;M30Anchors fresh,localEvidence;
  M30Fractals(w,confirmed);global.n=0;local=confirmed;candidates.n=0;live.n=0;
  int offset=MathMax(0,w.n-120);
  // compute30mConfirmations(slice(-120)): ATR/index limits use the sliced window too.
  M30Bars tail;tail.n=w.n-offset;for(int i=0;i<tail.n;i++)tail.b[i]=w.b[i+offset];
  for(int i=10;i<tail.n;i++){
    bool hi=true,lo=true;for(int k=i-10;k<i;k++){if(tail.b[k].h>=tail.b[i].h)hi=false;if(tail.b[k].l<=tail.b[i].l)lo=false;}
    if(hi!=lo)M30Push(global,tail,i,hi);
  }
  M30Confirm(tail,global,false,fresh);for(int i=0;i<fresh.n;i++){fresh.a[i].i+=offset;fresh.a[i].confirmed+=offset;}
  int last=confirmed.n>0?confirmed.p[confirmed.n-1].i:-1;
  int start=MathMax(5,last>=0?last+1:w.n-20);
  for(int i=start;i+5<w.n;i++)for(int h=0;h<2;h++) {
    bool high=h==0,ok=true;double price=high?w.b[i].h:w.b[i].l;
    for(int k=i-5;k<=i+5;k++){if(k==i)continue;double v=high?w.b[k].h:w.b[k].l;
      if(high?v>price||(k>i&&v==price):v<price||(k>i&&v==price))ok=false;}
    double atr=0;int from=MathMax(0,i-13);for(int k=from;k<=i;k++)atr+=k==from?w.b[k].h-w.b[k].l:M30TR(w,k);atr/=(i-from+1);
    bool retreat=false;for(int k=i+1;k<w.n;k++)if((high?price-w.b[k].c:w.b[k].c-price)>=atr)retreat=true;
    if(ok&&atr>0&&retreat)M30Push(candidates,w,i,high);
  }
  for(int i=MathMax(10,w.n-120);i+1<w.n;i++)for(int h=0;h<2;h++) {
    bool high=h==0,ok=true;for(int k=i-3;k<i;k++)if(high?w.b[k].h>w.b[i].h:w.b[k].l<w.b[i].l)ok=false;
    for(int k=i+1;k<MathMin(w.n,i+3);k++)if(high?w.b[k].h>=w.b[i].h:w.b[k].l<=w.b[i].l)ok=false;
    if(ok&&!M30Has(local,i,high))M30Push(local,w,i,high);
  }
  M30Confirm(w,local,true,localEvidence);evidence=fresh;M30MergeAnchors(evidence,localEvidence);
  int firstTail=last>=0?last+1:w.n-20;
  for(int k=0;k<evidence.n;k++){M30Anchor a=evidence.a[k];if(a.i>=firstTail&&!M30Has(candidates,a.i,a.high))M30Push(candidates,w,a.i,a.high);}
  M30Sort(candidates);
  M30Pivots intact;intact.n=0;
  for(int i=0;i<candidates.n;i++) {
    M30Pivot p=candidates.p[i];int opposite=-1;for(int j=0;j<candidates.n;j++)if(candidates.p[j].high!=p.high&&candidates.p[j].i>p.i){opposite=candidates.p[j].i;break;}
    bool ok=true;for(int k=p.i+1;k<w.n&&(opposite<0||k<=opposite);k++)if(p.high?w.b[k].h>p.price:w.b[k].l<p.price)ok=false;
    if(ok)intact.p[intact.n++]=p;
  }
  for(int i=0;i<intact.n;i++){
    M30Pivot p=intact.p[i];if(M30Has(confirmed,p.i,p.high))continue;
    bool eligible=confirmed.n==0||confirmed.p[confirmed.n-1].high!=p.high;
    if(!eligible){M30Pivot lastP=confirmed.p[confirmed.n-1];eligible=p.high?p.price>lastP.price:p.price<lastP.price;
      for(int j=0;j<intact.n;j++)if(intact.p[j].high!=p.high&&intact.p[j].i>lastP.i&&intact.p[j].i<p.i)eligible=true;}
    if(eligible)live.p[live.n++]=p;
  }
  M30Alternate(live);
  if(confirmed.n>0){M30Pivot lastP=confirmed.p[confirmed.n-1];
    for(int i=0;i<live.n;i++){M30Pivot p=live.p[i];if(p.high!=lastP.high||p.i<=lastP.i||(p.high?p.price<=lastP.price:p.price>=lastP.price))continue;
      bool separated=false;for(int k=0;k<live.n;k++)if(live.p[k].high!=lastP.high&&live.p[k].i>lastP.i&&live.p[k].i<p.i)separated=true;
      if(!separated){confirmed.n--;break;}
    }
  }
  shown=confirmed;for(int i=0;i<live.n;i++)shown.p[shown.n++]=live.p[i];M30Sort(shown);M30Labels(shown);
}
// Confirmation entries use labelled historical pivots plus the qualifying live endpoints.
void M30Signals(const M30Bars &w,M30Pivots &shown,M30Anchors &anchors) {
  M30Anchors evidence,finalAnchors;M30Visible(w,shown,evidence);
  M30Pivots usable;usable.n=0;
  // Terminal excludes first unlabelled confirmed H/L, but keeps unlabelled live endpoints.
  M30Pivots locked;M30Fractals(w,locked);
  for(int i=0;i<shown.n;i++)if(shown.p[i].label!=0||!M30Has(locked,shown.p[i].i,shown.p[i].high))usable.p[usable.n++]=shown.p[i];
  M30Confirm(w,usable,true,finalAnchors);anchors=finalAnchors;
  M30Anchors allowed;allowed.n=0;
  for(int i=0;i<evidence.n;i++)if(M30Has(usable,evidence.a[i].i,evidence.a[i].high))allowed.a[allowed.n++]=evidence.a[i];
  M30MergeAnchors(anchors,allowed);
  // Stable original confirmed-time ordering before the latest-three selection.
  for(int i=1;i<anchors.n;i++){M30Anchor a=anchors.a[i];int j=i-1;while(j>=0&&anchors.a[j].confirmed>a.confirmed){anchors.a[j+1]=anchors.a[j];j--;}anchors.a[j+1]=a;}
}
bool M30OneCandleExit(const M30Bars &w,int i,bool buy,long entryT) {
  if(i<2||w.b[i-1].t<entryT)return false;M30Bar p=w.b[i-1],r=w.b[i];
  for(int k=MathMax(0,i-4);k<i-1;k++)if(buy?w.b[k].h>p.h:w.b[k].l<p.l)return false;
  return buy?(r.h<p.h&&r.c<r.o&&r.c<p.l):(r.l>p.l&&r.c>r.o&&r.c>p.h);
}
double M30TrailingStop(bool buy,double entry,double initial,double quote,double current) {
  double risk=MathAbs(entry-initial);if(risk<=0)return current;
  int reached=(int)MathFloor((buy?quote-entry:entry-quote)/risk);
  if(reached<1)return current;double stop=entry+(buy?1:-1)*MathMax(0,reached-1)*risk;
  return buy?MathMax(stop,current):MathMin(stop,current);
}

struct M30Trade { bool exists,buy,exited; int pivot,entryI,exitI; double entry,sl,exit; };
// Original-stop selection stays independent of an earlier partial/trailing exit.
// This prevents a new same-side entry that the Terminal baseline never accepted.
M30Trade M30Baseline(const M30Bars &w,const M30Anchors &all) {
  M30Anchors recent;recent.n=0;
  for(int i=0;i<all.n;i++)if(!M30Spike(w,all.a[i].confirmed))recent.a[recent.n++]=all.a[i];
  M30Trade trade;trade.exists=false;trade.exited=false;
  for(int j=MathMax(0,recent.n-3);j<recent.n;j++) {
    M30Anchor a=recent.a[j];if(a.blocked)continue;int index=a.confirmed;
    bool buy=!a.high;double sl=buy?w.b[index].l:w.b[index].h;
    if(a.i+1>index||(buy?w.b[index].c<=sl:w.b[index].c>=sl))continue;
    if(trade.exists){if(!trade.exited){if(trade.buy==buy)continue;trade.exited=true;trade.exitI=index;}else if(trade.exitI>index)continue;}
    M30Trade next;next.exists=true;next.buy=buy;next.exited=false;next.pivot=a.i;next.entryI=index;next.entry=w.b[index].c;next.sl=sl;next.exitI=-1;next.exit=0;
    for(int k=index+1;k<w.n;k++) {
      M30Bar c=w.b[k];
      if(buy?c.l<=sl:c.h>=sl){next.exited=true;next.exitI=k;next.exit=buy?MathMin(c.o,sl):MathMax(c.o,sl);break;}
      bool exit=M30OneCandleExit(w,k,buy,w.b[index].t);
      if(!exit){M30Bars prefix;prefix.n=k+1;for(int z=0;z<=k;z++)prefix.b[z]=w.b[z];M30Pivots shown;M30Anchors evidence;M30Visible(prefix,shown,evidence);
        for(int z=0;z<shown.n;z++)if(shown.p[z].high==buy&&shown.p[z].t>=w.b[index].t)exit=true;}
      if(exit){next.exited=true;next.exitI=k;next.exit=c.c;break;}
    }trade=next;
  }return trade;
}
