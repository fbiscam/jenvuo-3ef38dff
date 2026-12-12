import { useEffect, useState } from "react";
import { CircleAlert } from "lucide-react";

/** Browser connectivity only; never mistake a closed market for an offline device. */
export function TerminalOfflineNotice() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  if (!offline) return null;
  return (
    <div role="status" aria-label="Internet connection" className="terminal-offline-notice">
      <CircleAlert aria-hidden="true" />
      <span>You're offline. The markets aren't. Don't miss your move.</span>
    </div>
  );
}