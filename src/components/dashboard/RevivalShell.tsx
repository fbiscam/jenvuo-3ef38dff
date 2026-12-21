import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Code2, KeyRound, Download, Funnel, GraduationCap, Image, Menu, MessageCircleDashed, MoreHorizontal, Newspaper, PanelLeft, Plus, Search, Terminal, X } from "lucide-react";
import { RevivalChatContext } from "./RevivalChatContext";
import { RevivalNewChatIcon } from "./RevivalNewChatIcon";
import JenvuMark from "@/components/JenvuMark";
import RevivalAccountMenu from "./RevivalAccountMenu";
import { chatSessionKey, parseSavedSession } from "@/lib/chat-session";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** Reference shell only; account access and page behavior stay with Jenvu. */
export default function RevivalShell({ pathname, name, email, avatar, userId, dark, onSignOut, children, notices }: {
  pathname: string; name: string; email: string; avatar: string; userId: string;
  dark: boolean; onSignOut: () => void; children: ReactNode; notices: ReactNode;
}) {
  const navigate = useNavigate();
  const [temporary, setTemporary] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [uploads, setUploads] = useState<File[]>([]);
  const newChat = (temp = false) => { setTemporary(temp); setEpoch((n) => n + 1); setUploads([]); if (pathname !== "/dashboard/chat") void navigate({ to: "/dashboard/chat", state: prev => ({ ...prev, dashboardDraft: "" }) }); };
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
  const settings = !["/dashboard", "/dashboard/chat", "/dashboard/news", "/dashboard/images", "/dashboard/students"].includes(pathname);
  return <RevivalChatContext.Provider value={{ temporary, epoch, uploads, setUploads, newChat }}><div className={`revival-dashboard nova-app ${pathname === "/dashboard/terminal" ? "revival-terminal" : ""} ${sidebar ? "" : "sidebar-collapsed"} ${dark ? "dark dash-dark" : ""}`}>
    {sidebar && <button className="sidebar-scrim" aria-label="Close sidebar" onClick={() => setSidebar(false)} />}
    <aside className="nova-sidebar" aria-label="Workspace navigation">
      <div className="sidebar-brand">
        <Link to="/dashboard" className="wordmark" onClick={closeMobile}><JenvuMark className="nova-mark" /><span className="wordmark-text">Jenvu</span></Link>
        <div className="sidebar-brand-tools">
          <button className="icon-button" aria-label="Search chats" onClick={() => setSearchOpen(!searchOpen)}><Search size={19} /></button>
          <button className="icon-button" aria-label="Collapse sidebar" onClick={() => setSidebar(false)}><PanelLeft size={19} /></button>
        </div>
      </div>
      <nav className="sidebar-links" aria-label="Workspace pages">
        <button className="new-chat" aria-label="New chat" title="New chat" onClick={() => { newChat(); closeMobile(); }}><RevivalNewChatIcon /><span>New chat</span></button>
        <button className="nav-item rail-search" aria-label="Search chats" title="Search chats" onClick={() => { setSidebar(true); setSearchOpen(true); }}><Search size={20}/><span>Search</span></button>
        <Link to="/dashboard/images" aria-label="Images" title="Images" className={`nav-item ${pathname === "/dashboard/images" ? "active" : ""}`} onClick={closeMobile}><Image size={20} /><span>Images</span></Link>
        <Link to="/dashboard/api" aria-label="API Keys" title="API Keys" className={`nav-item ${pathname === "/dashboard/api" ? "active" : ""}`} onClick={closeMobile}><KeyRound size={20} /><span>API Keys</span></Link>
        <Link to="/dashboard/terminal" aria-label="Terminal" title="Terminal" className={`nav-item ${pathname === "/dashboard/terminal" ? "active" : ""}`} onClick={closeMobile}><Terminal size={20} /><span>Terminal</span></Link>
        <Link to="/dashboard/students" aria-label="Students" title="Students" className={`nav-item ${pathname === "/dashboard/students" ? "active" : ""}`} onClick={closeMobile}><GraduationCap size={20}/><span>Students</span></Link>
        <DropdownMenu modal={false}><DropdownMenuTrigger asChild><button className="nav-item" aria-label="More" title="More"><MoreHorizontal size={20} /><span>More</span></button></DropdownMenuTrigger>
          <DropdownMenuContent className={`revival-account-menu ${dark ? "dark" : ""}`}><DropdownMenuItem asChild><Link to="/dashboard/news" onClick={closeMobile}><Newspaper size={18}/>News</Link></DropdownMenuItem><DropdownMenuItem asChild><Link to="/dashboard/code" onClick={closeMobile}><Code2 size={18}/>Code</Link></DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
      </nav>
      <div className="notebook-section"><h2>Notebooks</h2><Link to="/dashboard/students" className="nav-item"><Plus size={20} /><span>New notebook</span></Link></div>
      <div className="history"><div className="history-label">All<button className="icon-button" aria-label="Filter chats" onClick={() => setSearchOpen(!searchOpen)}><Funnel size={17} /></button></div>
        {searchOpen && <input className="search-input" aria-label="Search conversations" placeholder="Search chats…" value={search} onChange={(e) => setSearch(e.target.value)} />}
        {recent && recent.toLowerCase().includes(search.toLowerCase()) && <div className={`chat-row ${pathname === "/dashboard/chat" ? "active" : ""}`}><Link to="/dashboard/chat" className="chat-title" onClick={closeMobile}><span className="chat-title-text">{recent}</span></Link></div>}
      </div>
      <RevivalAccountMenu name={name} email={email} avatar={avatar} dark={dark} onSignOut={onSignOut} onNavigate={closeMobile} />
    </aside>
    <div className="nova-main">
      {pathname !== "/dashboard/images" && <header className="topbar"><div className="topbar-left">{!sidebar && <button className="icon-button" aria-label="Open sidebar" onClick={() => setSidebar(true)}><Menu size={22} /></button>}<span>{pathname === "/dashboard/news" ? "News" : ""}</span></div>
        {!settings && <div className="topbar-right"><Link to="/download" className="get-app"><Download size={16}/>Get app</Link>{["/dashboard", "/dashboard/chat"].includes(pathname) && <button className="icon-button" aria-label={temporary ? "Close temporary chat" : "Temporary chat"} title={temporary ? "Close temporary chat" : "Temporary chat"} onClick={() => { if (temporary) { setTemporary(false); setEpoch(0); if (pathname !== "/dashboard/chat") void navigate({ to: "/dashboard/chat", state: prev => ({ ...prev, dashboardDraft: "" }) }); } else newChat(true); }}>{temporary ? <X size={21}/> : <MessageCircleDashed size={21}/>}</button>}</div>}
      </header>}
      <div className="revival-notices">{notices}</div>
      {children}
    </div>
  </div></RevivalChatContext.Provider>;
}