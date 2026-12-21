import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUp, ChevronRight, MessageSquare, Newspaper, Terminal } from "lucide-react";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useCredits } from "@/hooks/useCredits";

/** Reference welcome screen, connected to Jenvu's existing Chat playground. */
export default function RevivalWelcome({ name }: { name: string }) {
  const { user } = useAuthUser();
  const credits = useCredits();
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const firstName = (name.trim() || user?.email?.split("@")[0] || "there").split(" ")[0];
  return (
    <section className="revival-welcome" aria-label="Your Jenvu workspace">
      <div className="revival-greeting">
        <h1>Happy holidays, {firstName}!</h1>
        <Link to="/dashboard/terminal" className="revival-celebrate"><Terminal size={17} />Explore your trading desk<ChevronRight size={15} /></Link>
      </div>
      <form className="revival-composer" onSubmit={(e) => {
        e.preventDefault();
        if (draft.trim()) void navigate({ to: "/dashboard/chat", state: (prev) => ({ ...prev, dashboardDraft: draft.trim() }) });
      }}>
        <textarea aria-label="Message Jenvu" placeholder="What can I help with?" value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} />
        <div className="revival-composer-tools">
          <Link to="/dashboard/chat" className="revival-tool"><MessageSquare size={18} />Chat</Link>
          <span>Jenvu AI</span>
          <button type="submit" aria-label="Continue in Chat" disabled={!draft.trim()}><ArrowUp size={20} /></button>
        </div>
      </form>
      <div className="revival-workspace-switch" aria-label="Workspace shortcuts">
        <Link to="/dashboard/chat">Chat</Link><Link to="/dashboard/news"><Newspaper size={15} />News</Link><Link to="/dashboard/terminal"><Terminal size={15} />Terminal</Link>
      </div>
      <p className="revival-credit-note">{credits.isLoading ? "Loading account credit…" : `$${credits.balance.toFixed(2)} API credit available`}<Link to="/dashboard/usage">View usage</Link></p>
    </section>
  );
}