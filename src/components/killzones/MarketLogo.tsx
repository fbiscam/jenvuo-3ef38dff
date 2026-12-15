import { AssetLogo } from "@/components/terminal/terminal-assets";
import flagGb from "@/assets/watchlist/flag-gb.svg";
import flagUs from "@/assets/watchlist/flag-us.svg";
import nasdaqLogo from "@/assets/killzones/nasdaq-logo.svg.asset.json";
import niftyLogo from "@/assets/killzones/nifty-nse-logo.png.asset.json";
import type { KillzoneMarket } from "@/lib/killzones";
/** Existing currency logos and official exchange marks identify instruments, not endorsements. */
export function MarketLogo({ market, size = 36 }: { market: KillzoneMarket; size?: number }) {
  if (market === "XAUUSD" || market === "BTCUSD" || market === "EURUSD") return <AssetLogo asset={market} size={size} />;
  if (market === "GBPUSD") return <span role="img" aria-label="GBP/USD" className="relative inline-block shrink-0" style={{ width: size, height: size }}><img src={flagGb} alt="" width={size * .72} height={size * .72} className="absolute left-0 top-0 rounded-full ring-2 ring-background" /><img src={flagUs} alt="" width={size * .72} height={size * .72} className="absolute bottom-0 right-0 rounded-full ring-2 ring-background" /></span>;
  return <span className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-1" style={{ width: size, height: size }}><img src={market === "NIFTY" ? niftyLogo.url : nasdaqLogo.url} alt={market === "NIFTY" ? "NIFTY · NSE" : "NASDAQ"} width={size - 8} height={size - 8} className="h-full w-full object-contain" /></span>;
}
