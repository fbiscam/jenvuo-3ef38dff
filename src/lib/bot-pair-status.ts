/** Each pair retains only its own observed heartbeat, never another pair's status. */
export const BOT_PAIR_REFRESH_MS = 60_000;
export const BOT_PAIR_LIVE_MS = 120_000;
export type BotPair = "XAUUSD" | "EURUSD" | "BTCUSD";
type Report = { mt5_account: string; symbol: string; updated_at: string };
type Session = { mt5_account: string; started_at: string; ended_at: string | null };
export type PairHeartbeats = Record<string, Partial<Record<BotPair, number>>>;

export function botPair(symbol: string): BotPair | null {
  return /XAU|GOLD/i.test(symbol) ? "XAUUSD" : /BTC/i.test(symbol) ? "BTCUSD" : /EURUSD/i.test(symbol) ? "EURUSD" : null;
}

export function mergePairHeartbeats(previous: PairHeartbeats, reports: readonly Report[]): PairHeartbeats {
  let next = previous;
  for (const report of reports) {
    const pair = botPair(report.symbol);
    const time = Date.parse(report.updated_at);
    if (!pair || !Number.isFinite(time)) continue;
    const account = next[report.mt5_account];
    if (time <= (account?.[pair] ?? 0)) continue;
    if (next === previous) next = { ...previous };
    next[report.mt5_account] = { ...account, [pair]: time };
  }
  return next;
}

export function isBotPairRunning(heartbeats: PairHeartbeats, account: string, pair: BotPair, sessions: readonly Session[], now: number): boolean {
  const seen = heartbeats[account]?.[pair];
  if (seen === undefined || seen > now || now - seen >= BOT_PAIR_LIVE_MS) return false;
  const latest = sessions.filter((session) => session.mt5_account === account)
    .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))[0];
  return !latest?.ended_at;
}