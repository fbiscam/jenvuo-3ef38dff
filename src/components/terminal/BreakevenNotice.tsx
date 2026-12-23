import { useState } from "react";
import { X } from "lucide-react";

/** Mounted per trade, so refreshes cannot reopen a dismissed notice. */
export function BreakevenNotice({ entry }: { entry: number }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return <div role="status" className="vela-breakeven-notice">
    <span className="vela-breakeven-title">Breakeven</span>
    <span>70% close · 30% running · SL {entry.toFixed(2)}</span>
    <button type="button" aria-label="Close Breakeven notice" onClick={() => setDismissed(true)}><X size={14} /></button>
  </div>;
}