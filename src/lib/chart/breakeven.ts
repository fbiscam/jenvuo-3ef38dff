import type { SwingEntryTrade, SwingHistoryBar } from './swing-entry-history';
/** Display guidance only. Closed OHLC cannot establish the order of two wicks. */
export function advanceBreakeven(trade: SwingEntryTrade, bar: SwingHistoryBar, live = false, trailing = false): void {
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
    trade.exitReason=wasArmed ? (trade.sl === trade.entry ? 'Breakeven' : 'Trailing stop') : 'SL';
    if(live)trade.exitOnForming=true;
    return;
  }
  const risk=Math.abs(trade.entry-initial);
  if(!wasArmed && risk>0 && (buy?bar.h>=trade.entry+risk:bar.l<=trade.entry-risk)){
    trade.breakevenT=bar.t;trade.sl=trade.entry;
    trade.partialClosePercent=70;trade.remainingPercent=30;
  }
  if (trade.breakevenT === undefined || risk <= 0) return;
  if (trailing) {
    const reached = Math.floor((buy ? bar.h - trade.entry : trade.entry - bar.l) / risk);
    const locked = Math.max(0, reached - 1, trade.lockedR ?? 0);
    const stop = trade.entry + (buy ? 1 : -1) * locked * risk;
    trade.sl = buy ? Math.max(trade.sl, stop) : Math.min(trade.sl, stop);
    trade.lockedR = locked;
  }
  // The close follows both extrema: don't claim the earlier wick hit a stop
  // promoted on this same candle, but a close beyond the new stop proves exit.
  if(buy?bar.c<=trade.sl:bar.c>=trade.sl){
    trade.exitT=bar.t;trade.exit=trade.sl;
    trade.exitReason=trade.sl===trade.entry?'Breakeven':'Trailing stop';
    if(live)trade.exitOnForming=true;
  }
}

/** Retain the most protective observed live stop across a history refresh. */
export function retainTrailingStop(trade: SwingEntryTrade, previous: SwingEntryTrade): SwingEntryTrade {
  if (trade.entryT !== previous.entryT || previous.breakevenT === undefined) return trade;
  return { ...trade, initialSl: previous.initialSl ?? trade.initialSl ?? trade.sl,
    sl: trade.side === 'BUY' ? Math.max(trade.sl, previous.sl) : Math.min(trade.sl, previous.sl),
    breakevenT: previous.breakevenT, lockedR: Math.max(trade.lockedR ?? 0, previous.lockedR ?? 0),
    partialClosePercent: 70, remainingPercent: 30 };
}
