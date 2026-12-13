import { isMarketClosed } from "../signals/qualification";

/** While Gold is closed, fetch history ending at the last open hour, not crypto weekend prints. */
export function goldHistoryEndMs(now: number): number | undefined {
  if (!isMarketClosed(new Date(now))) return undefined;
  const hour = 3_600_000;
  let start = Math.floor(now / hour) * hour;
  while (isMarketClosed(new Date(start))) start -= hour;
  return start + hour - 1;
}

/** Terminal history must not switch to thin spot-token order books. */
export function isTerminalGoldProvider(provider: string): boolean {
  return provider === "Gate" || provider === "Binance";
}