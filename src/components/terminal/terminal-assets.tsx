import btcAsset from "@/assets/terminal/bitcoin-logo-transparent.png.asset.json";
import flagEu from "@/assets/watchlist/flag-eu.svg";
import flagUs from "@/assets/watchlist/flag-us.svg";
import { cn } from "@/lib/utils";
import { XauUsdLogo } from "./XauUsdLogo";

/** Markets the Terminal can chart. */
export type ChartAsset = "XAUUSD" | "BTCUSD" | "EURUSD";

export const CHART_ASSETS: Array<{ symbol: ChartAsset; label: string; title: string; decimals: number }> = [
  { symbol: "XAUUSD", label: "XAU/USD", title: "Gold / U.S. Dollar", decimals: 2 },
  { symbol: "BTCUSD", label: "BTC/USD", title: "Bitcoin / U.S. Dollar", decimals: 2 },
  { symbol: "EURUSD", label: "EUR/USD", title: "Euro / U.S. Dollar", decimals: 5 },
];

export const assetInfo = (asset: ChartAsset) => CHART_ASSETS.find((a) => a.symbol === asset) ?? CHART_ASSETS[0]!;

export const parseChartAsset = (value: unknown): ChartAsset =>
  value === "BTCUSD" || value === "EURUSD" ? value : "XAUUSD";

/** Crypto trades 24/7; Gold and EUR/USD close for the weekend. */
export const hasWeekendClose = (asset: ChartAsset) => asset !== "BTCUSD";

/** Round market logo: gold coin, Bitcoin mark, or overlapping EU/US flags. */
export function AssetLogo({ asset, size = 22, className }: { asset: ChartAsset; size?: number; className?: string }) {
  if (asset === "XAUUSD") return <XauUsdLogo size={size} className={className} />;
  if (asset === "BTCUSD")
    return (
      <img
        src={btcAsset.url}
        alt="BTC/USD"
        width={size}
        height={size}
        className={cn("shrink-0 rounded-full object-cover", className)}
        style={{ width: size, height: size }}
      />
    );
  const flag = Math.round(size * 0.72);
  // Cut a see-through gap around the front flag instead of a solid ring, so any background shows through.
  const gap = `radial-gradient(circle at ${size - flag / 2}px ${size - flag / 2}px, transparent ${flag / 2 + Math.max(1, size / 16)}px, #000 ${flag / 2 + Math.max(1, size / 16) + 0.5}px)`;
  return (
    <span role="img" aria-label="EUR/USD" className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }}>
      <img src={flagEu} alt="" className="absolute left-0 top-0 rounded-full object-cover" style={{ width: flag, height: flag, maskImage: gap, clipPath: "circle(50%)" }} />
      <img src={flagUs} alt="" className="absolute bottom-0 right-0 rounded-full object-cover" style={{ width: flag, height: flag, clipPath: "circle(50%)" }} />
    </span>
  );
}
