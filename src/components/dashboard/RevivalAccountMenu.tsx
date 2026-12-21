import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowUpRight, CircleHelp, Code2, Gauge, Gem, Globe2, ImageIcon, Keyboard, Link2, LogOut, Moon, Settings, Settings2, Smile, Sparkles, Sun, Upload, UserRoundPen, Wand2 } from "lucide-react";
import { SETTINGS_PAGES } from "@/components/settings/SettingsNav";
import { saveSiteTheme } from "@/lib/site-theme";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
export default function RevivalAccountMenu({ name, email, avatar, plan, dark, onSignOut, onNavigate }: { name: string; email: string; avatar: string; plan: string; dark: boolean; onSignOut: () => void; onNavigate: () => void }) {
 const [compact,setCompact]=useState(false);
 useEffect(()=>{const media=window.matchMedia("(max-width:700px)");const update=()=>setCompact(media.matches);update();media.addEventListener("change",update);return()=>media.removeEventListener("change",update);},[]);
 const menuClass = `revival-account-menu revival-reference-menu ${dark ? "dark" : ""}`;
 return <div className="sidebar-bottom"><div className="profile-row">
 <Link to="/dashboard/profile" className="profile-button" onClick={onNavigate} aria-label="Your profile"><img className="avatar" src={avatar} alt="" width={36} height={36}/><span><strong>{name || email.split("@")[0] || "Your account"}</strong><small>{plan}</small></span></Link>
 <DropdownMenu modal={false}><DropdownMenuTrigger asChild><button className="icon-button" aria-label="Open account settings" title="Settings"><Settings size={22}/></button></DropdownMenuTrigger>
 <DropdownMenuContent side={compact ? "top" : "right"} align="end" sideOffset={12} avoidCollisions={compact} className={menuClass}>
 <DropdownMenuLabel>Account</DropdownMenuLabel>
 <DropdownMenuItem asChild><Link to="/dashboard/usage" onClick={onNavigate}><Gauge/>Usage limits</Link></DropdownMenuItem>
 <DropdownMenuItem asChild><Link to="/dashboard/billing" onClick={onNavigate}><Settings2/>Manage subscription</Link></DropdownMenuItem>
 <DropdownMenuItem asChild><Link to="/dashboard/pay" onClick={onNavigate}><Sparkles/>Upgrade to Jenvu Pro</Link></DropdownMenuItem>
 <DropdownMenuLabel>Preferences</DropdownMenuLabel>
 <DropdownMenuItem asChild><Link to="/dashboard/profile" onClick={onNavigate}><UserRoundPen/>Personal Intelligence</Link></DropdownMenuItem>
 <DropdownMenuItem asChild><Link to="/dashboard/profile" onClick={onNavigate}><Smile/>Avatar</Link></DropdownMenuItem>
 <DropdownMenuItem disabled title="Gems is not enabled"><Gem/>Gems</DropdownMenuItem>
 <DropdownMenuSub><DropdownMenuSubTrigger>{dark ? <Moon/> : <Sun/>}Theme</DropdownMenuSubTrigger><DropdownMenuSubContent className={menuClass}><DropdownMenuItem onSelect={() => saveSiteTheme("light")}><Sun/>Light</DropdownMenuItem><DropdownMenuItem onSelect={() => saveSiteTheme("dark")}><Moon/>Dark</DropdownMenuItem></DropdownMenuSubContent></DropdownMenuSub>
 <DropdownMenuItem disabled title="Scheduled tasks are not enabled"><Wand2/>Task settings</DropdownMenuItem>
 <DropdownMenuItem disabled title="Browser is not enabled"><Globe2/>Browser</DropdownMenuItem>
 <DropdownMenuItem disabled title="Media watermark is not enabled"><ImageIcon/>Media watermark</DropdownMenuItem>
 <DropdownMenuSub><DropdownMenuSubTrigger><Code2/>Developer Mode</DropdownMenuSubTrigger><DropdownMenuSubContent className={menuClass}>{SETTINGS_PAGES.filter(p => ["API Keys", "Models", "Code"].includes(p.label)).map(({to,label,icon:Icon}) => <DropdownMenuItem key={to} asChild><Link to={to as "/dashboard"} onClick={onNavigate}><Icon/>{label}</Link></DropdownMenuItem>)}</DropdownMenuSubContent></DropdownMenuSub>
 <DropdownMenuItem disabled title="Keyboard shortcuts are not enabled"><Keyboard/>Keyboard shortcuts<span className="shortcut">Ctrl+/</span></DropdownMenuItem>
 <DropdownMenuLabel>Data &amp; privacy</DropdownMenuLabel>
 <DropdownMenuItem disabled title="Memory import is not enabled"><Upload/>Import memory to Jenvu</DropdownMenuItem>
 <DropdownMenuItem disabled title="Public sharing links are not enabled"><Link2/>Your public links</DropdownMenuItem>
 <DropdownMenuSub><DropdownMenuSubTrigger><Settings2/>All Jenvu settings</DropdownMenuSubTrigger><DropdownMenuSubContent className={menuClass}>{SETTINGS_PAGES.map(({to,label,icon:Icon}) => <DropdownMenuItem key={to} asChild><Link to={to as "/dashboard"} onClick={onNavigate}><Icon/>{label}</Link></DropdownMenuItem>)}<DropdownMenuItem asChild><Link to="/help" onClick={onNavigate}><CircleHelp/>Help<ArrowUpRight/></Link></DropdownMenuItem><DropdownMenuItem onSelect={onSignOut}><LogOut/>Sign out</DropdownMenuItem></DropdownMenuSubContent></DropdownMenuSub>
 </DropdownMenuContent></DropdownMenu></div></div>;
}
