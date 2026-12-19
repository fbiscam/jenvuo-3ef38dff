import { useId } from "react";
import type { MarketSchedule } from "@/lib/killzones";

/** An illustrative activity profile from scheduled windows, never price/return data. */
export function SessionActivity({ market, hour }: { market: MarketSchedule; hour?: number }) {
  const gradient = useId();
  const points = Array.from({ length: 97 }, (_, i) => {
    const time = i / 4;
    const strength = market.windows.reduce((highest, window) => {
      const middle = (window.start + window.end) / 2;
      const distance = Math.abs(time - middle) / ((window.end - window.start) / 2 + .75);
      return Math.max(highest, Math.max(0, 1 - distance));
    }, 0);
    return `${20 + time / 24 * 680},${126 - strength * 88}`;
  });
  const line = `M ${points.join(" L ")}`;
  return <section aria-label="Session activity profile" className="mt-6 rounded-none border border-gc-line bg-gc-surface p-4 sm:p-5">
    <div className="flex flex-wrap justify-between gap-2"><h3 className="text-sm font-medium">The daily rhythm</h3><span className="text-xs text-gc-ink-muted">{market.clock.replaceAll("_", " ")}</span></div>
    <svg role="img" aria-label={`${market.name} illustrative session activity, not price growth`} viewBox="0 0 720 166" className="mt-4 block w-full text-foreground">
      <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity=".16" /><stop offset="100%" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
      {[38, 82, 126].map(y => <path key={y} d={`M20 ${y} H700`} stroke="currentColor" strokeOpacity=".08" fill="none" />)}
      {market.windows.map(window => <rect key={window.name} x={20 + window.start / 24 * 680} y="22" width={(window.end - window.start) / 24 * 680} height="104" rx="4" fill="currentColor" opacity=".05" />)}
      <path d={`${line} L700 126 L20 126 Z`} fill={`url(#${gradient})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      {hour !== undefined && <path d={`M${20 + hour / 24 * 680} 22 V130`} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />}
      {[0, 6, 12, 18, 24].map(time => <text key={time} x={20 + time / 24 * 680} y="156" textAnchor={time === 0 ? "start" : time === 24 ? "end" : "middle"} fill="currentColor" opacity=".6" fontSize="13">{String(time).padStart(2, "0")}:00</text>)}
    </svg>
    <p className="text-xs leading-relaxed text-gc-ink-muted">Illustrative session activity—not live volume, price growth or a return forecast. Shaded areas mark the scheduled windows.</p>
  </section>;
}