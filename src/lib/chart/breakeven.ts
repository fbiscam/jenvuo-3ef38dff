import type { SwingEntryTrade, SwingHistoryBar } from './swing-entry-history';
/** Display guidance only. Closed OHLC cannot establish the order of two wicks. */
export function advanceBreakeven(trade: SwingEntryTrade, bar: SwingHistoryBar, live = false): void {
  if(trade.exitT !== undefined || bar.t <= trade.entryT)return;
  const buy=trade.side==='BUY';
  const initial=trade.initialSl ?? trade.sl;
  trade.initialSl=initial;
  const wasArmed=trade.breakevenT !== undefined;
  const stopped=wasArmed && live ? (buy?bar.c<=trade.sl:bar.c>=trade.sl) : (buy?bar.l<=trade.sl:bar.h>=trade.sl);
  if(stopped){
    trade.exitT=bar.t;
    trade.exit=buy?Math.min(bar.o,trade.sl):Math.max(bar.o,trade.sl);
    if(live)trade.exit=trade.sl;
    trade.exitReason=wasArmed?'Breakeven':'SL';
    if(live)trade.exitOnForming=true;
    return;
  }
  const risk=Math.abs(trade.entry-initial);
  if(!wasArmed && risk>0 && (buy?bar.h>=trade.entry+risk:bar.l<=trade.entry-risk)){
    trade.breakevenT=bar.t;trade.sl=trade.entry;
    trade.partialClosePercent=70;trade.remainingPercent=30;
    // The close follows both extrema; earlier entry-touch wicks are ambiguous.
    if(buy?bar.c<=trade.entry:bar.c>=trade.entry){
      trade.exitT=bar.t;trade.exit=trade.entry;trade.exitReason='Breakeven';
      if(live)trade.exitOnForming=true;
    }
  }
}
