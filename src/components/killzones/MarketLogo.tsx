import { AssetLogo } from "@/components/terminal/terminal-assets";
import flagGb from "@/assets/watchlist/flag-gb.svg";
import flagUs from "@/assets/watchlist/flag-us.svg";
import nasdaqLogo from "@/assets/killzones/nasdaq-market-transparent.png.asset.json";
import niftyLogo from "@/assets/killzones/nifty-50-market-transparent.png.asset.json";
import type { KillzoneMarket } from "@/lib/killzones";
/** Existing currency logos and official exchange marks identify instruments, not endorsements. */
export function MarketLogo({ market, size = 36 }: { market: KillzoneMarket; size?: number }) {
  if (market === "XAUUSD" || market === "BTCUSD" || market === "EURUSD") return <AssetLogo asset={market} size={size} />;
  if (market === "GBPUSD") {
    const flag = size * .72, cut = flag / 2 + Math.max(1, size / 16);
    // See-through gap around the front flag instead of a solid ring.
    const gap = `radial-gradient(circle at ${size - flag / 2}px ${size - flag / 2}px, transparent ${cut}px, #000 ${cut + 0.5}px)`;
    return <span role="img" aria-label="GBP/USD" className="relative inline-block shrink-0" style={{ width: size, height: size }}><img src={flagGb} alt="" width={flag} height={flag} className="absolute left-0 top-0 rounded-full object-cover" style={{ width: flag, height: flag, maskImage: gap, clipPath: "circle(50%)" }} /><img src={flagUs} alt="" width={flag} height={flag} className="absolute bottom-0 right-0 rounded-full object-cover" style={{ width: flag, height: flag, clipPath: "circle(50%)" }} /></span>;
  }
  return <span className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full" style={{ width: size, height: size }}><img src={market === "NIFTY" ? niftyLogo.url : nasdaqLogo.url} alt={market === "NIFTY" ? "NIFTY 50" : "NASDAQ"} width={size} height={size} className="h-full w-full object-cover" /></span>;
}
