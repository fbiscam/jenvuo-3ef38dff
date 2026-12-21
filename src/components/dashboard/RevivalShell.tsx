import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Code2, KeyRound, Download, Funnel, GraduationCap, Image, Menu, MessageCircleDashed, MoreHorizontal, MoreVertical, Pin, Pencil, Trash2, Newspaper, PanelLeftOpen, Plus, Search, Terminal, X } from "lucide-react";
import { RevivalChatContext } from "./RevivalChatContext";
import { RevivalNewChatIcon } from "./RevivalNewChatIcon";
import JenvuMark from "@/components/JenvuMark";
import RevivalAccountMenu from "./RevivalAccountMenu";
import { listConversations, changeConversation, historyKey } from "@/lib/chat-history";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PLAYGROUND_DEFAULT_MODEL } from "@/lib/playground";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** Reference shell only; account access and page behavior stay with Jenvu. */
export default function RevivalShell({ pathname, name, email, avatar, userId, plan, dark, onSignOut, children, notices }: {
  pathname: string; name: string; email: string; avatar: string; userId: string;
  plan: string; dark: boolean; onSignOut: () => void; children: ReactNode; notices: ReactNode;
}) {
  const navigate = useNavigate();
  const [activeId,setActiveId]=useState<string|null>(null);
  const [selectedModel,setSelectedModel]=useState(PLAYGROUND_DEFAULT_MODEL);
  const client=useQueryClient();
  const [dialog,setDialog]=useState<{id:string;action:"rename"|"delete";title:string}|null>(null);
  const [rename,setRename]=useState("");
  const [temporary, setTemporary] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [uploads, setUploads] = useState<File[]>([]);
  const newChat = (temp = false) => { setActiveId(crypto.randomUUID()); setTemporary(temp); setEpoch((n) => n + 1); setUploads([]); if (pathname !== "/dashboard/chat") void navigate({ to: "/dashboard/chat", state: prev => ({ ...prev, dashboardDraft: "" }) }); };
  const [sidebar, setSidebar] = useState(true);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const history=useInfiniteQuery({queryKey:[...historyKey(userId),search],initialPageParam:0,queryFn:({pageParam})=>listConversations(userId,pageParam,search),getNextPageParam:(last,pages)=>last.length===50?pages.flat().length:undefined,enabled:!!userId});
  const chats=history.data?.pages.flat()??[];
  const edit=useMutation({mutationFn:(v:{id:string;action:'pin'|'rename'|'delete';value?:string|boolean})=>changeConversation(userId,v.id,v.action,v.value),onSuccess:(_r,v)=>{void client.invalidateQueries({queryKey:historyKey(userId)});setDialog(null);if(v.action==='delete'&&v.id===activeId)newChat();},onError:e=>toast.error(e.message)});
  const openChat=(id:string)=>{setActiveId(id);setTemporary(false);setEpoch(n=>n+1);closeMobile();if(pathname!=="/dashboard/chat")void navigate({to:"/dashboard/chat",state:prev=>({...prev,dashboardDraft:""})});};
  useEffect(() => { if (window.innerWidth <= 700) setSidebar(false); }, []);
  useEffect(()=>{if(!userId)return;let saved:string|null=null;try{saved=localStorage.getItem(`jenvu.active-chat.${userId}`);}catch{}setActiveId(saved&&/^[0-9a-f-]{36}$/i.test(saved)?saved:crypto.randomUUID());},[userId]);
  useEffect(()=>{if(!userId||!activeId||temporary)return;try{localStorage.setItem(`jenvu.active-chat.${userId}`,activeId);}catch{}},[userId,activeId,temporary]);
  useEffect(() => {
    const open = () => setSidebar(true);
    window.addEventListener("jenvu:open-mobile-nav", open);
    return () => window.removeEventListener("jenvu:open-mobile-nav", open);
  }, []);
  const closeMobile = () => { if (window.innerWidth <= 700) setSidebar(false); };
  const settings = !["/dashboard", "/dashboard/chat", "/dashboard/news", "/dashboard/images", "/dashboard/students"].includes(pathname);
  return <RevivalChatContext.Provider value={{ activeId, setActiveId, selectedModel, setSelectedModel, temporary, epoch, uploads, setUploads, newChat }}><div className={`revival-dashboard nova-app ${pathname === "/dashboard/terminal" ? "revival-terminal" : ""} ${sidebar ? "" : "sidebar-collapsed"} ${dark ? "dark dash-dark" : ""}`}>
    {sidebar && <button className="sidebar-scrim" aria-label="Close sidebar" onClick={() => setSidebar(false)} />}
    <aside className="nova-sidebar" aria-label="Workspace navigation">
      <div className="sidebar-brand">
        <button type="button" className="wordmark sidebar-logo-toggle" aria-label={sidebar ? "Collapse sidebar" : "Open sidebar"} title={sidebar ? "Collapse sidebar" : "Open sidebar"} onClick={()=>setSidebar(!sidebar)}><span className="logo-open-icon"><PanelLeftOpen size={22}/></span><JenvuMark className="nova-mark" /><span className="wordmark-text">Jenvu</span><span className="sidebar-toggle-tip">{sidebar ? "Close sidebar" : "Open sidebar"}</span></button>
        <div className="sidebar-brand-tools">
          <button className="icon-button" aria-label="Search chats" onClick={() => setSearchOpen(!searchOpen)}><Search size={19} /></button>
          
        </div>
      </div>
      <nav className="sidebar-links" aria-label="Workspace pages">
        <button className="new-chat" aria-label="New chat" title="New chat" onClick={() => { newChat(); closeMobile(); }}><RevivalNewChatIcon /><span>New chat</span></button>
        <button className="nav-item rail-search" aria-label="Search chats" title="Search chats" onClick={() => { setSidebar(true); setSearchOpen(true); }}><Search size={20}/><span>Search</span></button>
        <Link to="/dashboard/images" aria-label="Images" title="Images" className={`nav-item ${pathname === "/dashboard/images" ? "active" : ""}`} onClick={closeMobile}><Image size={20} /><span>Images</span></Link>
        <Link to="/dashboard/api" aria-label="API Keys" title="API Keys" className={`nav-item ${pathname === "/dashboard/api" ? "active" : ""}`} onClick={closeMobile}><KeyRound size={20} /><span>API Keys</span></Link>
        <Link to="/dashboard/terminal" aria-label="Terminal" title="Terminal" className={`nav-item ${pathname === "/dashboard/terminal" ? "active" : ""}`} onClick={closeMobile}><Terminal size={20} /><span>Terminal</span></Link>
        <Link to="/dashboard/students" aria-label="Students" title="Students" className={`nav-item ${pathname === "/dashboard/students" ? "active" : ""}`} onClick={closeMobile}><GraduationCap size={20}/><span>Students</span></Link>
        <DropdownMenu modal={false}><DropdownMenuTrigger asChild><button className="nav-item sidebar-more" aria-label="More" title="More"><MoreHorizontal size={20} /><span>More</span></button></DropdownMenuTrigger>
          <DropdownMenuContent className={`revival-account-menu ${dark ? "dark" : ""}`}><DropdownMenuItem asChild><Link to="/dashboard/news" onClick={closeMobile}><Newspaper size={18}/>News</Link></DropdownMenuItem><DropdownMenuItem asChild><Link to="/dashboard/code" onClick={closeMobile}><Code2 size={18}/>Code</Link></DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
      </nav>
      <div className="notebook-section"><h2>Notebooks</h2><Link to="/dashboard/students" className="nav-item"><Plus size={20} /><span>New notebook</span></Link></div>
      <div className="history"><div className="history-label">All<button className="icon-button" aria-label="Filter chats" onClick={() => setSearchOpen(!searchOpen)}><Funnel size={17} /></button></div>
        {searchOpen && <input className="search-input" aria-label="Search conversations" placeholder="Search chats…" value={search} onChange={(e) => setSearch(e.target.value)} />}
        {chats.map(c=><div key={c.id} className={`chat-row ${activeId===c.id?"active":""}`}><button className="chat-title" onClick={()=>openChat(c.id)}><span className="chat-title-text">{c.title}</span></button>{c.pinned&&<Pin size={14} aria-label="Pinned"/>}<DropdownMenu modal={false}><DropdownMenuTrigger asChild><button className="icon-button chat-more" aria-label={`Options for ${c.title}`}><MoreVertical size={17}/></button></DropdownMenuTrigger><DropdownMenuContent className={`revival-account-menu ${dark?'dark':''}`}><DropdownMenuItem onSelect={()=>edit.mutate({id:c.id,action:'pin',value:!c.pinned})}><Pin/>{c.pinned?'Unpin':'Pin'}</DropdownMenuItem><DropdownMenuItem onSelect={()=>{setDialog({id:c.id,action:'rename',title:c.title});setRename(c.title);}}><Pencil/>Rename</DropdownMenuItem><DropdownMenuItem onSelect={()=>setDialog({id:c.id,action:'delete',title:c.title})}><Trash2/>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>)}
        {history.isError&&<button onClick={()=>void history.refetch()}>Try loading chats again</button>}
        {history.hasNextPage&&<button onClick={()=>void history.fetchNextPage()}>Load more chats</button>}
      </div>
      <RevivalAccountMenu name={name} email={email} avatar={avatar} plan={plan} dark={dark} onSignOut={onSignOut} onNavigate={closeMobile} />
    </aside>
    <div className="nova-main">
      {pathname !== "/dashboard/images" && <header className="topbar"><div className="topbar-left">{!sidebar && <button className="icon-button" aria-label="Open sidebar" onClick={() => setSidebar(true)}><Menu size={22} /></button>}<span>{pathname === "/dashboard/news" ? "News" : ["/dashboard","/dashboard/chat"].includes(pathname) ? chats.find(c=>c.id===activeId)?.title??"" : ""}</span></div>
        {!settings && <div className="topbar-right"><Link to="/download" className="get-app"><Download size={16}/>Get app</Link>{["/dashboard", "/dashboard/chat"].includes(pathname) && <button className="icon-button" aria-label={temporary ? "Close temporary chat" : "Temporary chat"} title={temporary ? "Close temporary chat" : "Temporary chat"} onClick={() => { if (temporary) { setTemporary(false); setActiveId(crypto.randomUUID()); setEpoch(n=>n+1); if (pathname !== "/dashboard/chat") void navigate({ to: "/dashboard/chat", state: prev => ({ ...prev, dashboardDraft: "" }) }); } else newChat(true); }}>{temporary ? <X size={21}/> : <MessageCircleDashed size={21}/>}</button>}</div>}
      </header>}
      <div className="revival-notices">{notices}</div>
      {children}
    </div>
  </div><Dialog open={!!dialog} onOpenChange={open=>{if(!open)setDialog(null);}}><DialogContent className={`revival-account-menu ${dark?'dark':''}`}><DialogTitle>{dialog?.action==='rename'?'Rename this chat':'Delete chat?'}</DialogTitle>{dialog?.action==='rename'?<form onSubmit={e=>{e.preventDefault();if(dialog)edit.mutate({id:dialog.id,action:'rename',value:rename});}}><input aria-label="Chat name" value={rename} maxLength={128} onChange={e=>setRename(e.target.value)}/><button disabled={!rename.trim()||edit.isPending}>Rename</button></form>:<><p>This permanently removes “{dialog?.title}” from your history.</p><button disabled={edit.isPending} onClick={()=>{if(dialog)edit.mutate({id:dialog.id,action:'delete'});}}>Delete</button></>}</DialogContent></Dialog></RevivalChatContext.Provider>;
}