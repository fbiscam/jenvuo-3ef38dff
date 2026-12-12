import { useEffect, useState } from "react";
import { Info } from "lucide-react";

/** Mounted anew on each fullscreen entry; hiding the hint never exits the chart. */
export function FullscreenNotice({ onExit }: { onExit: () => void }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 5_000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;
  return (
    <button type="button" aria-label="Exit fullscreen chart" onClick={onExit} className="terminal-zen-exit">
      <Info className="terminal-zen-info" aria-hidden="true" />
      <span>Panels hidden. Press ESC to show panels.</span>
    </button>
  );
}