import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Code2, KeyRound, Download, Funnel, Images, Menu, MessageCircleDashed, MoreHorizontal, MoreVertical, MessageSquare, Share2, Pin, Pencil, Trash2, Newspaper, Check, Flag, RotateCw, PanelLeft, PanelLeftOpen, Settings2, Search, Terminal, X } from "lucide-react";
import { RevivalShortcuts } from "./RevivalShortcuts";
import { shortcutAction } from "@/lib/assistant-preferences";
import { saveSiteTheme } from "@/lib/site-theme";
import { shareChat, sharedChatUrl, sharedLinksKey } from "@/lib/chat-sharing";
import { RevivalChatContext } from "./RevivalChatContext";
import { RevivalNewChatIcon } from "./RevivalNewChatIcon";
import { JxDashboardMark } from "@/components/jxbot/JxBotFeatures";
import { ChartNoAxesCombined } from "lucide-react";
import JenvuMark from "@/components/JenvuMark";
import RevivalAccountMenu from "./RevivalAccountMenu";
import SubscriptionAccessBoundary from "./SubscriptionAccessBoundary";
import { chatRelativeDate, shouldStartNewChat, shouldExpandAfterTerminal } from "@/lib/chat-navigation";
import { readConversation, listConversations, changeConversation, historyKey } from "@/lib/chat-history";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PLAYGROUND_DEFAULT_MODEL } from "@/lib/playground";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** Reference shell only; account access and page behavior stay with Jenvu. */
export default function RevivalShell({ pathname, name, email, avatar, userId, plan, dark, onSignOut, children, notices }: {
  pathname: string; name: string; email: string; avatar: string; userId: string;
  plan: string; dark: boolean; onSignOut: () => void; children: ReactNode; notices: ReactNode;
}) {
  const navigate = useNavigate();
  const [hasChatContent,setHasChatContent]=useState(false);
  const [taskMode,setTaskMode]=useState(false);
  const [shortcuts,setShortcuts]=useState(false);
  const [sharing,setSharing]=useState<string|null>(null);
  const [sharedUrl,setSharedUrl]=useState("");
  const [activeId,setActiveId]=useState<string|null>(null);
  const [selectedModel,setSelectedModel]=useState(PLAYGROUND_DEFAULT_MODEL);
  const client=useQueryClient();
  const [dialog,setDialog]=useState<{id:string;action:"rename"|"delete";title:string}|null>(null);
  const [rename,setRename]=useState("");
  const [temporary, setTemporary] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [uploads, setUploads] = useState<File[]>([]);
  const newChat = (temp = false) => { if(!shouldStartNewChat(pathname,hasChatContent||chats.some(c=>c.id===activeId),temporary,temp))return; setHasChatContent(false); setActiveId(crypto.randomUUID()); setTemporary(temp); setEpoch((n) => n + 1); setUploads([]); if (pathname !== "/dashboard/chat") void navigate({ to: "/dashboard/chat", state: prev => ({ ...prev, dashboardDraft: "" }) }); };
  const [sidebar, setSidebar] = useState(pathname!=="/dashboard/terminal");
  const previousPath = useRef(pathname);
  useLayoutEffect(() => {
    if (pathname === "/dashboard/terminal") setSidebar(false);
    else if (shouldExpandAfterTerminal(previousPath.current, pathname, window.innerWidth)) setSidebar(true);
    document.querySelectorAll<HTMLElement>(".nova-main, main.settings-page").forEach(el => el.scrollTo({ top: 0, left: 0, behavior: "instant" }));
    previousPath.current = pathname;
  }, [pathname]);
  const [compact, setCompact] = useState(false);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [filter,setFilter]=useState<"All"|"Ready"|"Needs attention"|"In progress">("All");
  const history=useInfiniteQuery({queryKey:[...historyKey(userId),"sidebar",filter],initialPageParam:0,queryFn:({pageParam})=>listConversations(userId,pageParam,"",filter),getNextPageParam:(last,pages)=>last.length===50?pages.flat().length:undefined,enabled:!!userId});
  const chats=history.data?.pages.flat()??[];
  const searchHistory=useInfiniteQuery({queryKey:[...historyKey(userId),"modal",search],initialPageParam:0,queryFn:({pageParam})=>listConversations(userId,pageParam,search),getNextPageParam:(last,pages)=>last.length===50?pages.flat().length:undefined,enabled:!!userId&&searchOpen});
  const searchChats=searchHistory.data?.pages.flat()??[];
  const exportChat=async(id:string,title:string)=>{try{const saved=await readConversation(userId,id);if(!saved)throw new Error("Could not export this chat.");const text=`# ${title}\n\n`+saved.turns.map(t=>`## ${t.role==='user'?'You':'Jenvu'}\n\n${t.display??t.content}`).join("\n\n");const url=URL.createObjectURL(new Blob([text],{type:"text/markdown;charset=utf-8"}));const a=document.createElement('a');a.href=url;a.download=`${title.replace(/[^a-z0-9 -]/gi,'').trim()||'Jenvu chat'}.md`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch{toast.error("Could not export this chat. Please try again.");}};

  const share=useMutation({mutationFn:(id:string)=>shareChat(userId,id),onSuccess:id=>{setSharedUrl(sharedChatUrl(id));void client.invalidateQueries({queryKey:sharedLinksKey(userId)});},onError:e=>toast.error(e.message)});
  const edit=useMutation({mutationFn:(v:{id:string;action:'pin'|'rename'|'delete';value?:string|boolean})=>changeConversation(userId,v.id,v.action,v.value),onSuccess:(_r,v)=>{void client.invalidateQueries({queryKey:historyKey(userId)});setDialog(null);if(v.action==='delete'&&v.id===activeId)newChat();},onError:e=>toast.error(e.message)});
  const openChat=(id:string)=>{setSearchOpen(false);setHasChatContent(true);setActiveId(id);setTemporary(false);setEpoch(n=>n+1);closeMobile();if(pathname!=="/dashboard/chat")void navigate({to:"/dashboard/chat",state:prev=>({...prev,dashboardDraft:""})});};
  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const sync = () => setCompact(media.matches);
    sync(); if (media.matches) setSidebar(false);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  useLayoutEffect(()=>{if(!userId)return;let saved:string|null=null;try{saved=localStorage.getItem(`jenvu.active-chat.${userId}`);}catch{}setActiveId(saved&&/^[0-9a-f-]{36}$/i.test(saved)?saved:crypto.randomUUID());},[userId]);
  useEffect(()=>{if(!userId||!activeId||temporary)return;try{localStorage.setItem(`jenvu.active-chat.${userId}`,activeId);}catch{}},[userId,activeId,temporary]);
  useEffect(() => {
    const open = () => setSidebar(true);
    const showShortcuts=()=>setShortcuts(true);
    window.addEventListener("jenvu:shortcuts",showShortcuts);
    window.addEventListener("jenvu:open-mobile-nav", open);
    return () => {window.removeEventListener("jenvu:open-mobile-nav", open);window.removeEventListener("jenvu:shortcuts",showShortcuts);};
  }, []);
  const closeMobile = () => { if (window.innerWidth <= 700) setSidebar(false); };
  useEffect(()=>{const handle=(e:KeyboardEvent)=>{const action=shortcutAction(e);if(!action||e.repeat)return;e.preventDefault();if(action==='new')newChat();if(action==='search'){setSidebar(true);setSearchOpen(true);requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('[aria-label="Search conversations"]')?.focus());}if(action==='sidebar')setSidebar(v=>!v);if(action==='settings')void navigate({to:'/dashboard/personal-intelligence'});if(action==='theme')saveSiteTheme(dark?'light':'dark');if(action==='shortcuts')setShortcuts(v=>!v);if(action==='prompt')document.querySelector<HTMLTextAreaElement>('.nova-main textarea')?.focus();if(action==='model')document.querySelector<HTMLButtonElement>('.nova-main button[aria-label="Choose a model"]')?.click();if(action==='stop')document.querySelector<HTMLButtonElement>('.nova-main button[aria-label="Stop reply"]')?.click();if(action==='voice')document.querySelector<HTMLButtonElement>('.nova-main button[aria-label="Voice query"],.nova-main button[aria-label="Stop voice input"]')?.click();if(action==='attach'){const button=document.querySelector<HTMLButtonElement>('.nova-main button[aria-label="Attach files"],.nova-main button[aria-label="Attach study notes"],.nova-main button[aria-label="Add photo"]');if(button?.getAttribute('aria-haspopup')==='menu'){button.focus();button.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));}else button?.click();}};window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle);},[pathname,dark,hasChatContent,temporary]);
  const openSearch = () => { setSidebar(true); setSearchOpen(true); requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[aria-label="Search conversations"]')?.focus()); };
  const conversationItems = (c: (typeof chats)[number]) => <><DropdownMenuItem onSelect={()=>edit.mutate({id:c.id,action:"pin",value:!c.pinned})}><Pin/>{c.pinned?"Unpin":"Pin"}</DropdownMenuItem><DropdownMenuItem onSelect={()=>{setDialog({id:c.id,action:"rename",title:c.title});setRename(c.title);}}><Pencil/>Rename</DropdownMenuItem><DropdownMenuItem onSelect={()=>{setSharing(c.id);setSharedUrl("");}}><Share2/>Share</DropdownMenuItem><DropdownMenuItem onSelect={()=>void exportChat(c.id,c.title)}><Download/>Export</DropdownMenuItem><DropdownMenuItem onSelect={()=>setDialog({id:c.id,action:"delete",title:c.title})}><Trash2/>Delete</DropdownMenuItem></>;
  const currentChat = chats.find(c=>c.id===activeId);
  const settings = !["/dashboard", "/dashboard/chat", "/dashboard/news", "/dashboard/images", "/dashboard/students"].includes(pathname);
  return <RevivalChatContext.Provider value={{ setHasChatContent, taskMode, setTaskMode, activeId, setActiveId, selectedModel, setSelectedModel, temporary, epoch, uploads, setUploads, newChat, requestShare: () => { if(activeId&&!temporary){setSharing(activeId);setSharedUrl("");} } }}><div className={`revival-dashboard nova-app ${pathname === "/dashboard/terminal" ? "revival-terminal jenvu-terminal-shell" : ""} ${sidebar ? "" : "sidebar-collapsed"} ${dark ? "dark dash-dark" : ""}`}>
    {sidebar && <button className="sidebar-scrim" aria-label="Close sidebar" onClick={() => setSidebar(false)} />}
    <aside className="nova-sidebar" aria-label="Workspace navigation">
      <div className="sidebar-brand">
        <button type="button" className="wordmark sidebar-logo-toggle" aria-label={sidebar ? "Jenvu — collapse sidebar" : "Open sidebar"} title={sidebar ? "Collapse sidebar" : "Open sidebar"} onClick={()=>setSidebar(!sidebar)}><span className="logo-open-icon"><PanelLeftOpen size={22}/></span><JenvuMark className="nova-mark" /><span className="wordmark-text">Jenvu</span><span className="sidebar-toggle-tip">{sidebar ? "Close sidebar" : "Open sidebar"}</span></button>
        <div className="sidebar-brand-tools">
          <button className="icon-button" aria-label="Search chats" onClick={openSearch}><Search size={19} /></button>
          <button className="icon-button" aria-label="Collapse sidebar" title="Collapse sidebar" onClick={() => setSidebar(false)}><PanelLeft size={19}/></button>
          
        </div>
      </div>
      <nav className="sidebar-links" aria-label="Workspace pages">
        <button className={`new-chat ${["/dashboard", "/dashboard/chat", "/dashboard/overview"].includes(pathname) ? "active" : ""}`} aria-label="New chat" title="New chat" onClick={() => { newChat(); closeMobile(); }}><RevivalNewChatIcon /><span>New chat</span></button>
        <button className="nav-item rail-search" aria-label="Search chats" title="Search chats" onClick={openSearch}><Search size={20}/><span>Search</span></button>
        <Link to="/dashboard/images" aria-label="Images" title="Images" className={`nav-item ${pathname === "/dashboard/images" ? "active" : ""}`} onClick={closeMobile}><Images size={20} /><span>Images</span></Link>
        <Link to="/dashboard/api" aria-label="API Keys" title="API Keys" className={`nav-item ${pathname === "/dashboard/api" ? "active" : ""}`} onClick={closeMobile}><KeyRound size={20} /><span>API Keys</span></Link>
        <Link to="/dashboard/terminal" aria-label="Terminal" title="Terminal" className={`nav-item ${pathname === "/dashboard/terminal" ? "active" : ""}`} onClick={closeMobile}><Terminal size={20} /><span>Terminal</span></Link>
        <Link to="/dashboard/jx-bot" aria-label="JX Bot" title="JX Bot" className={`nav-item ${pathname === "/dashboard/jx-bot" ? "active" : ""}`} onClick={closeMobile}><JxDashboardMark/><span>JX Bot</span></Link>
        <Link to="/dashboard/bot-usage" search={{page:0}} aria-label="Bot Usage" title="Bot Usage" className={`nav-item ${pathname === "/dashboard/bot-usage" ? "active" : ""}`} onClick={closeMobile}><ChartNoAxesCombined strokeWidth={1.5}/><span>Bot Usage</span></Link>
        <Link to="/dashboard/news" aria-label="News" title="News" className={`nav-item ${pathname === "/dashboard/news" ? "active" : ""}`} onClick={closeMobile}><Newspaper size={20}/><span>News</span></Link>
        <Link to="/dashboard/code" aria-label="Code" title="Code" className={`nav-item ${pathname === "/dashboard/code" ? "active" : ""}`} onClick={closeMobile}><Code2 size={20}/><span>Code</span></Link>
      </nav>
      <div className="history"><div className="history-label">{filter}<DropdownMenu modal={false}><DropdownMenuTrigger asChild><button className="icon-button" aria-label="Filter chats"><Funnel size={17}/></button></DropdownMenuTrigger><DropdownMenuContent align="start" className={`revival-account-menu revival-history-filter ${dark?"dark":""}`}>{(["All","Ready","Needs attention","In progress"] as const).map(f=><DropdownMenuItem key={f} onSelect={()=>setFilter(f)}>{f==="Ready"?<span className="filter-ready-dot"/>:f==="Needs attention"?<Flag className="filter-attention"/>:f==="In progress"?<RotateCw/>:<span className="filter-icon-space"/>}<span>{f}</span>{f===filter&&<Check className="filter-check"/>}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu></div>
        {chats.map(c=><div key={c.id} className={`chat-row ${activeId===c.id && ["/dashboard", "/dashboard/chat", "/dashboard/overview"].includes(pathname)?"active":""}`}><button className="chat-title" onClick={()=>openChat(c.id)}><span className="chat-title-text">{c.title}</span></button>{c.pinned&&<Pin size={14} aria-label="Pinned"/>}<DropdownMenu modal={false}><DropdownMenuTrigger asChild><button className="icon-button chat-more" aria-label={`Options for ${c.title}`}><MoreVertical size={17}/></button></DropdownMenuTrigger><DropdownMenuContent align="start" sideOffset={6} collisionPadding={12} className={`revival-account-menu revival-chat-menu ${dark?"dark":""}`}>{conversationItems(c)}</DropdownMenuContent></DropdownMenu></div>)}
        {history.isError&&<button onClick={()=>void history.refetch()}>Try loading chats again</button>}
        {history.hasNextPage&&<button onClick={()=>void history.fetchNextPage()}>Load more chats</button>}
      </div>
      <RevivalAccountMenu name={name} email={email} avatar={avatar} plan={plan} dark={dark} onSignOut={onSignOut} onNavigate={closeMobile} onShortcuts={()=>setShortcuts(true)} />
    </aside>
    <div className="nova-main">
      {!["/dashboard/images","/dashboard/terminal"].includes(pathname) && <header className="topbar"><div className="topbar-left">{!sidebar && compact && <button className="icon-button" aria-label="Open sidebar" onClick={() => setSidebar(true)}><Menu size={22} /></button>}</div>
        {!settings && <div className="topbar-right">{!temporary&&chats.some(c=>c.id===activeId)&&["/dashboard","/dashboard/chat"].includes(pathname)&&<button className="get-app" aria-label="Share chat" onClick={()=>{setSharing(activeId);setSharedUrl("");}}><Share2 size={16}/>Share</button>}{currentChat&&!temporary&&["/dashboard","/dashboard/chat"].includes(pathname)&&<DropdownMenu modal={false}><DropdownMenuTrigger asChild><button className="icon-button" aria-label="Conversation options"><MoreVertical size={21}/></button></DropdownMenuTrigger><DropdownMenuContent align="end" className={`revival-account-menu revival-chat-menu ${dark?"dark":""}`}>{conversationItems(currentChat)}</DropdownMenuContent></DropdownMenu>}{(!["/dashboard", "/dashboard/chat", "/dashboard/students"].includes(pathname) || !hasChatContent) && <Link to="/download" className="get-app"><Download size={16}/>Get app</Link>}{["/dashboard", "/dashboard/chat", "/dashboard/students"].includes(pathname) && <button className="icon-button" aria-label={temporary ? "Close temporary chat" : "Temporary chat"} title={temporary ? "Close temporary chat" : "Temporary chat"} onClick={() => { if (temporary) { setTemporary(false); setActiveId(crypto.randomUUID()); setEpoch(n=>n+1); if (pathname !== "/dashboard/chat") void navigate({ to: "/dashboard/chat", state: prev => ({ ...prev, dashboardDraft: "" }) }); } else newChat(true); }}>{temporary ? <X size={21}/> : <MessageCircleDashed size={21}/>}</button>}</div>}
      </header>}
      <div className="revival-notices">{notices}</div>
      <SubscriptionAccessBoundary userId={userId} pathname={pathname}>{children}</SubscriptionAccessBoundary>
    </div>
  </div><Dialog open={searchOpen} onOpenChange={open=>{setSearchOpen(open);if(!open)setSearch("");}}><DialogContent className="revival-search-dialog [&>button.absolute]:hidden" overlayClassName="revival-search-backdrop"><DialogTitle className="sr-only">Search chats</DialogTitle><div className="revival-search-field"><Search size={20}/><input autoFocus aria-label="Search conversations" placeholder="Search chats" value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button className="revival-search-clear" aria-label="Clear chat search" onClick={()=>setSearch("")}>Clear</button>}<DialogClose asChild><button type="button" className="revival-search-close" aria-label="Close chat search"><X size={20}/></button></DialogClose></div><div className="revival-search-results"><p>{search?"Results":"Recents"}</p>{searchHistory.isFetching&&!searchHistory.isFetchingNextPage?<div className="revival-search-skeleton" role="status" aria-label="Searching chats"><span/><span/><span/></div>:searchHistory.isError?<button onClick={()=>void searchHistory.refetch()}>Try loading chats again</button>:!searchChats.length?<p>{search?"No conversations found":"No conversations yet"}</p>:searchChats.map(c=><button key={c.id} className="revival-search-result" onClick={()=>openChat(c.id)}><MessageSquare size={21}/><span>{c.title}</span><time>{chatRelativeDate(c.updated_at)}</time></button>)}{searchHistory.hasNextPage&&<button className="assistant-pill" onClick={()=>void searchHistory.fetchNextPage()}>Load more chats</button>}</div></DialogContent></Dialog><Dialog open={!!dialog} onOpenChange={open=>{if(!open)setDialog(null);}}><DialogContent className={`revival-account-menu revival-chat-dialog ${dark?'dark':''}`}><DialogTitle>{dialog?.action==='rename'?'Rename this chat':'Delete chat?'}</DialogTitle>{dialog?.action==='rename'?<form onSubmit={e=>{e.preventDefault();if(dialog)edit.mutate({id:dialog.id,action:'rename',value:rename});}}><input aria-label="Chat name" value={rename} maxLength={128} onChange={e=>setRename(e.target.value)}/><p className="revival-rename-counter">{rename.length}/128</p><div className="revival-dialog-actions"><button type="button" className="assistant-pill" onClick={()=>setDialog(null)}>Cancel</button><button className="assistant-pill primary" disabled={!rename.trim()||edit.isPending}>Rename</button></div></form>:<><p>This will delete prompts, responses, and feedback from your Jenvu History, plus any content you created.</p><div className="revival-dialog-actions"><button className="assistant-pill" onClick={()=>setDialog(null)}>Cancel</button><button className="assistant-pill primary" disabled={edit.isPending} onClick={()=>{if(dialog)edit.mutate({id:dialog.id,action:'delete'});}}>Delete</button></div></>}</DialogContent></Dialog><RevivalShortcuts open={shortcuts} onOpenChange={setShortcuts} dark={dark}/><Dialog open={!!sharing} onOpenChange={v=>{if(!v)setSharing(null);}}><DialogContent className={`assistant-dialog ${dark?'dark':''}`}><DialogTitle>Share this chat?</DialogTitle><p>Anyone with the public link can read this text snapshot. Review your messages and AI replies for private information before sharing. Attachments are excluded, but replies may quote them.</p>{sharedUrl?<><input aria-label="Public chat link" readOnly value={sharedUrl}/><button className="assistant-pill primary" onClick={()=>void navigator.clipboard.writeText(sharedUrl).then(()=>toast.success('Link copied')).catch(()=>toast.error('Could not copy link'))}>Copy link</button><Link to="/dashboard/public-links" onClick={()=>setSharing(null)}>Manage public links</Link></>:<button className="assistant-pill primary" disabled={share.isPending} onClick={()=>{if(sharing)share.mutate(sharing);}}>Create public link</button>}</DialogContent></Dialog></RevivalChatContext.Provider>;
}