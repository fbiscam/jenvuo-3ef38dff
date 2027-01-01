import type { IssuedSignal } from './chart/issued-signal';
import type { SwingEntryTrade } from './chart/swing-entry-history';

/** Broker volume is always rounded DOWN; never increase the owner's requested exposure. */
export function copierLot(balance: number, minimum: number, step: number, maximum: number, fixed = 0): number {
  if (![balance, minimum, step, maximum, fixed].every(Number.isFinite) || balance <= 0 || minimum <= 0 || step <= 0 || maximum < minimum || fixed < 0) return 0;
  const requested = fixed > 0 ? fixed : balance * 0.05 / 2500;
  const lot = Math.floor((Math.min(requested, maximum) + 1e-10) / step) * step;
  return lot + 1e-10 < minimum ? 0 : Number(lot.toFixed(8));
}
export function copierPartial(volume: number, minimum: number, step: number): number {
  if (volume <= 0 || minimum <= 0 || step <= 0) return 0;
  const partial = Math.floor((volume * 0.7 + 1e-10) / step) * step;
  return partial + 1e-10 >= minimum && volume - partial + 1e-10 >= minimum ? Number(partial.toFixed(8)) : 0;
}
export function copierChartAllowed(symbol: string, timeframe: number): boolean {
  return /^(?:XAUUSD|GOLD)(?:[._-]?[A-Za-z0-9]+)?$/.test(symbol.toUpperCase()) && timeframe === 30;
}
/** Existing accepted entries and exits cannot be undone by a later recomputed overlay. */
export function retainCopierSignal(previous: IssuedSignal | null, next: IssuedSignal | null): IssuedSignal | null {
  if (!previous) return next;
  if (!next || next.trade.entryT < previous.trade.entryT) return previous;
  if (next.trade.entryT > previous.trade.entryT) return next;
  if (previous.trade.exitT !== undefined) return previous;
  const p=previous.trade,n=next.trade;
  return { ...next, trade: { ...n, entry:p.entry, initialSl:p.initialSl??p.sl,
    sl:p.side==='BUY'?Math.max(p.sl,n.sl):Math.min(p.sl,n.sl),
    ...(p.breakevenT!==undefined?{breakevenT:p.breakevenT}:{}),
    lockedR:Math.max(p.lockedR??0,n.lockedR??0) } };
}
export function copierWire(trade: SwingEntryTrade | null, now: number, allowed: boolean, entryWindowSeconds = 300) {
  if (!trade) return { signal_id: '', state: 'waiting', entry_allowed: false, side: '', entry: 0, initial_sl: 0, sl: 0, risk: 0, partial: false, rr: 0, exit: 0 };
  const original = trade.initialSl ?? trade.sl;
  return { signal_id: String(trade.entryT / 1000), state: trade.exitT === undefined ? 'open' : 'closed',
    entry_allowed: allowed && trade.exitT === undefined && now >= trade.entryT + 1800000 && now - (trade.entryT + 1800000) <= entryWindowSeconds * 1000,
    side: trade.side, entry: trade.entry, initial_sl: original, sl: trade.sl, risk: Math.abs(trade.entry - original),
    partial: trade.breakevenT !== undefined, rr: trade.lockedR ?? 0, exit: trade.exit ?? 0 };
}
