import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Funnel, GraduationCap, Image, Menu, MoreHorizontal, Newspaper, PanelLeft, Plus, Search, SquarePen, Terminal } from "lucide-react";
import JenvuMark from "@/components/JenvuMark";
import RevivalAccountMenu from "./RevivalAccountMenu";
import { chatSessionKey, parseSavedSession } from "@/lib/chat-session";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** Reference shell only; account access and page behavior stay with Jenvu. */
export default function RevivalShell({ pathname, name, email, avatar, userId, dark, onSignOut, children, notices }: {
  pathname: string; name: string; email: string; avatar: string; userId: string;
  dark: boolean; onSignOut: () => void; children: ReactNode; notices: ReactNode;
}) {
  const [sidebar, setSidebar] = useState(true);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [recent, setRecent] = useState("");
  useEffect(() => { if (window.innerWidth <= 700) setSidebar(false); }, []);
  useEffect(() => {
    const open = () => setSidebar(true);
    window.addEventListener("jenvu:open-mobile-nav", open);
    return () => window.removeEventListener("jenvu:open-mobile-nav", open);
  }, []);
  useEffect(() => {
    if (!userId) return;
    const saved = parseSavedSession(localStorage.getItem(chatSessionKey(userId)));
    setRecent(saved?.turns.find((turn) => turn.role === "user")?.display || saved?.turns.find((turn) => turn.role === "user")?.content || "");
  }, [userId, pathname]);
  const closeMobile = () => { if (window.innerWidth <= 700) setSidebar(false); };
  const settings = !["/dashboard", "/dashboard/chat", "/dashboard/news"].includes(pathname);
  return <div className={`revival-dashboard nova-app ${pathname === "/dashboard/terminal" ? "revival-terminal" : ""} ${sidebar ? "" : "sidebar-collapsed"} ${dark ? "dark dash-dark" : ""}`}>
    {sidebar && <button className="sidebar-scrim" aria-label="Close sidebar" onClick={() => setSidebar(false)} />}
    <aside className="nova-sidebar" aria-label="Workspace navigation">
      <div className="sidebar-brand">
        <Link to="/dashboard" className="wordmark" onClick={closeMobile}><JenvuMark className="nova-mark" />Jenvu</Link>
        <div className="sidebar-brand-tools">
          <button className="icon-button" aria-label="Search chats" onClick={() => setSearchOpen(!searchOpen)}><Search size={19} /></button>
          <button className="icon-button" aria-label="Collapse sidebar" onClick={() => setSidebar(false)}><PanelLeft size={19} /></button>
        </div>
      </div>
      <nav className="sidebar-links" aria-label="Workspace pages">
        <Link to="/dashboard" className="new-chat" onClick={closeMobile}><SquarePen size={20} />New chat</Link>
        <Link to="/dashboard/news" className={`nav-item ${pathname === "/dashboard/news" ? "active" : ""}`} onClick={closeMobile}><Newspaper size={20} />News</Link>
        <Link to="/dashboard/chat" className={`nav-item ${pathname === "/dashboard/chat" ? "active" : ""}`} onClick={closeMobile}><Image size={20} />Images</Link>
        <Link to="/dashboard/terminal" className={`nav-item ${pathname === "/dashboard/terminal" ? "active" : ""}`} onClick={closeMobile}><Terminal size={20} />Terminal</Link>
        <button className="nav-item unavailable" disabled title="Student tools are not enabled"><GraduationCap size={20} />Students</button>
        <DropdownMenu modal={false}><DropdownMenuTrigger asChild><button className="nav-item"><MoreHorizontal size={20} />More</button></DropdownMenuTrigger>
          <DropdownMenuContent className={`revival-account-menu ${dark ? "dark" : ""}`}><DropdownMenuItem asChild><Link to="/dashboard/settings" onClick={closeMobile}>Settings</Link></DropdownMenuItem><DropdownMenuItem asChild><Link to="/dashboard/billing" onClick={closeMobile}>Explore Jenvu Pro</Link></DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
      </nav>
      <div className="notebook-section"><h2>Notebooks</h2><button className="nav-item unavailable" disabled title="Notebooks are not enabled"><Plus size={20} />New notebook</button></div>
      <div className="history"><div className="history-label">All<button className="icon-button" aria-label="Filter chats" onClick={() => setSearchOpen(!searchOpen)}><Funnel size={17} /></button></div>
        {searchOpen && <input className="search-input" aria-label="Search conversations" placeholder="Search chats…" value={search} onChange={(e) => setSearch(e.target.value)} />}
        {recent && recent.toLowerCase().includes(search.toLowerCase()) && <div className={`chat-row ${pathname === "/dashboard/chat" ? "active" : ""}`}><Link to="/dashboard/chat" className="chat-title" onClick={closeMobile}><span className="chat-title-text">{recent}</span></Link></div>}
      </div>
      <RevivalAccountMenu name={name} email={email} avatar={avatar} dark={dark} onSignOut={onSignOut} onNavigate={closeMobile} />
    </aside>
    <div className="nova-main">
      <header className="topbar"><div className="topbar-left">{!sidebar && <button className="icon-button" aria-label="Open sidebar" onClick={() => setSidebar(true)}><Menu size={22} /></button>}<span>{pathname === "/dashboard/news" ? "News" : ""}</span></div>
        {!settings && <div className="topbar-right"><Link to="/dashboard/usage" className="get-app">View usage</Link><Link to="/dashboard/profile" className="top-avatar" aria-label="Your profile"><img src={avatar} alt="" width={29} height={29} /></Link></div>}
      </header>
      <div className="revival-notices">{notices}</div>
      {children}
    </div>
  </div>;
}