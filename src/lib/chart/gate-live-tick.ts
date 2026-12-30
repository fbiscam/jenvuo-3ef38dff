/** Public executions only: never use another contract or an internal transfer. */
export function gateGoldTick(message: unknown): number | null {
  if (!message || typeof message !== "object") return null;
  const data = message as Record<string, unknown>;
  if (data["channel"] !== "futures.trades" || data["event"] !== "update" || !Array.isArray(data["result"])) return null;
  let price: number | null = null;
  for (const value of data["result"]) {
    if (!value || typeof value !== "object") continue;
    const trade = value as Record<string, unknown>;
    if (trade["contract"] !== "XAU_USDT" || trade["is_internal"] === true) continue;
    const next = Number(trade["price"]);
    if (Number.isFinite(next) && next > 0) price = next;
  }
  return price;
}

/** Anchor once to the displayed scale, not to a moving independent spot quote. */
export function gateGoldScale(displayPrice: number | null, executionPrice: number): number | null {
  if (displayPrice == null || !Number.isFinite(displayPrice) || displayPrice <= 0 || !Number.isFinite(executionPrice) || executionPrice <= 0) return null;
  const scale = displayPrice / executionPrice;
  return Math.abs(scale - 1) <= 0.03 ? scale : null;
}

/** Public last-execution quote for the same contract, readable from any browser. */
export const GATE_GOLD_REST_URL = "https://api.gateio.ws/api/v4/futures/usdt/tickers?contract=XAU_USDT";

/** Backup when the socket is blocked: the same contract's last execution only. */
export function gateGoldRestTick(payload: unknown): number | null {
  if (!Array.isArray(payload)) return null;
  for (const value of payload) {
    if (!value || typeof value !== "object") continue;
    const row = value as Record<string, unknown>;
    if (row["contract"] !== "XAU_USDT") continue;
    const price = Number(row["last"]);
    return Number.isFinite(price) && price > 0 ? price : null;
  }
  return null;
}
