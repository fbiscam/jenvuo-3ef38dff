import { isMarketClosed } from "../signals/qualification";

/** While Gold is closed, fetch history ending at the last open hour, not crypto weekend prints. */
export function goldHistoryEndMs(now: number): number | undefined {
  if (!isMarketClosed(new Date(now))) return undefined;
  const minute = 60_000;
  let start = Math.floor(now / minute) * minute;
  while (isMarketClosed(new Date(start))) start -= minute;
  return start + minute - 1;
}

/** Terminal history must not switch to thin spot-token order books. */
export function isTerminalGoldProvider(provider: string): boolean {
  return provider === "Gate" || provider === "Binance";
}