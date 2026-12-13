import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import type { SwingEntryTrade } from "@/lib/chart/swing-entry-history";

/** One timer per active setup; hidden tabs never queue reminders. */
export function SwingHoldNotice({ trade }: { trade: SwingEntryTrade }) {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setEnabled(!motion.matches);
  }, []);
  useEffect(() => {
    if (!enabled) { setVisible(false); return; }
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setVisible(true);
    }, 300_000);
    return () => window.clearInterval(timer);
  }, [enabled]);
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), 5_000);
    return () => window.clearTimeout(timer);
  }, [visible]);
  return <div className="terminal-swing-reminder">
    {visible && <div role="status" className="terminal-swing-toast">
      <Check size={16} aria-hidden="true" />
      <span>Hold for next swing entry <small>{trade.side} · SL {trade.sl.toFixed(trade.sl < 10 ? 5 : 2)}</small></span>
      <button type="button" aria-label="Dismiss hold reminder" onClick={() => setVisible(false)}><X size={14} /></button>
    </div>}
    <button type="button" className="terminal-swing-reminder-control" onClick={() => setEnabled(v => !v)}>
      {enabled ? "Pause hold reminders" : "Resume hold reminders"}
    </button>
  </div>;
}
