import { parseTwelveDataBars } from "./twelve-data";

export async function fetchTwelveDataGold(timeframe: string, limit: number, key: string) {
  const interval = timeframe.endsWith("m") ? timeframe.replace("m", "min") : timeframe === "1d" ? "1day" : timeframe;
  const url = new URL("https://api.twelvedata.com/time_series");
  url.search = new URLSearchParams({ symbol: "XAU/USD", interval, outputsize: String(Math.min(5000, limit)), timezone: "UTC", apikey: key }).toString();
  // Never expose the URL or provider diagnostics: they can contain the private key.
  let response: Response;
  try { response = await fetch(url, { signal: AbortSignal.timeout(8000) }); }
  catch { throw new Error("Twelve Data Gold feed unavailable"); }
  if (!response.ok) throw new Error("Twelve Data Gold feed unavailable");
  const bars = parseTwelveDataBars(await response.json());
  if (bars.length < 10) throw new Error("Twelve Data Gold feed unavailable");
  return bars;
}