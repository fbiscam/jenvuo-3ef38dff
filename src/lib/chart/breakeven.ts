import type { SwingEntryTrade, SwingHistoryBar } from './swing-entry-history';
/** Display guidance only. Closed OHLC cannot establish the order of two wicks. */
export function advanceBreakeven(trade: SwingEntryTrade, bar: SwingHistoryBar, live = false, trailing = false): void {
  if(trade.exitT !== undefined || bar.t <= trade.entryT)return;
  const buy=trade.side==='BUY';
  const initial=trade.initialSl ?? trade.sl;
  trade.initialSl=initial;
  const wasArmed=trade.breakevenT !== undefined;
  const previous = trade.liveRiskBar?.t === bar.t && (live || trade.stopArmedT === bar.t) ? trade.liveRiskBar : undefined;
  const oldStop = trade.sl;
  // Once armed, a newly observed wick touch counts even if price bounced before
  // this update. An unchanged pre-arm wick must not close the trade retroactively.
  const low = previous && bar.l >= previous.l ? bar.c : bar.l;
  const high = previous && bar.h <= previous.h ? bar.c : bar.h;
  const stopped = live || previous ? (buy ? low <= trade.sl : high >= trade.sl) : (buy ? bar.l <= trade.sl : bar.h >= trade.sl);
  if (live) trade.liveRiskBar = { t: bar.t, h: bar.h, l: bar.l };
  if(stopped){
    trade.exitT=bar.t;
    trade.exit=buy?Math.min(bar.o,trade.sl):Math.max(bar.o,trade.sl);
    if(live)trade.exit=trade.sl;
    trade.exitReason=wasArmed ? (trade.sl === trade.entry ? 'Breakeven' : 'Trailing stop') : 'SL';
    if(live)trade.exitOnForming=true;
    return;
  }
  const risk=Math.abs(trade.entry-initial);
  if (risk > 0 && Number.isFinite(risk)) {
    const reached = Math.floor((buy ? bar.h - trade.entry : trade.entry - bar.l) / risk);
    const milestones = [...(trade.rrMilestones ?? [])];
    const recorded = milestones.at(-1)?.r ?? 0;
    for (let r = recorded + 1; r <= reached; r++) milestones.push({ r, t: bar.t, live });
    if (milestones.length) trade.rrMilestones = milestones;
  }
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
  if (trade.sl !== oldStop) trade.stopArmedT = bar.t;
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
  if (trade.entryT !== previous.entryT || trade.side !== previous.side) return trade;
  if (previous.exitT !== undefined) return { ...previous };
  if (previous.breakevenT === undefined) return trade;
  return { ...trade, initialSl: previous.initialSl ?? trade.initialSl ?? trade.sl,
    ...(previous.liveRiskBar ? { liveRiskBar: { ...previous.liveRiskBar } } : {}),
    ...(previous.stopArmedT !== undefined ? { stopArmedT: previous.stopArmedT } : {}),
    ...(previous.rrMilestones ? { rrMilestones: previous.rrMilestones.map(m => ({ ...m })) } : {}),
    sl: trade.side === 'BUY' ? Math.max(trade.sl, previous.sl) : Math.min(trade.sl, previous.sl),
    breakevenT: previous.breakevenT, lockedR: Math.max(trade.lockedR ?? 0, previous.lockedR ?? 0),
    partialClosePercent: 70, remainingPercent: 30 };
}
