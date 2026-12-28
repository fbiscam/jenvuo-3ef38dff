import { useState } from "react";
import { X } from "lucide-react";

/** Mounted per trade, so refreshes cannot reopen a dismissed notice. */
export function BreakevenNotice({ stop, lockedR }: { stop: number; lockedR: number }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return <div role="status" className="vela-breakeven-notice">
    <span className="vela-breakeven-title">{lockedR > 0 ? `Trailing stop · +${lockedR}R` : 'Breakeven'}</span>
    <span>70% close · 30% running · SL {stop.toFixed(2)}</span>
    <button type="button" aria-label="Close Breakeven notice" onClick={() => setDismissed(true)}><X size={14} /></button>
  </div>;
}