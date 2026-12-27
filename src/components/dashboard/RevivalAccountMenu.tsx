import { TaskSettingsIcon, SettingsGearIcon } from "@/components/settings/SettingsIcons";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CircleHelp, FileCheck2, Globe2, Keyboard, Link2, LogOut, Moon, Settings, Settings2, ShieldCheck, SlidersHorizontal, Sun, UserRound } from "lucide-react";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useAssistantPreferences } from "./useAssistantPreferences";
import { toast } from "sonner";
import { Check, Clock3, Circle, CircleUserRound, Info, Sparkles, Images } from "lucide-react";
import { saveSiteTheme } from "@/lib/site-theme";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
export default function RevivalAccountMenu({ name, email, avatar, plan, dark, onSignOut, onNavigate, onShortcuts = () => window.dispatchEvent(new Event("jenvu:shortcuts")) }: { name: string; email: string; avatar: string; plan: string; dark: boolean; onSignOut: () => void; onNavigate: () => void; onShortcuts?: () => void }) {
 const {user}=useAuthUser();
 const {preferences,query,mutation}=useAssistantPreferences(user?.id??"");
 const setWatermark=(enabled:boolean)=>mutation.mutate({media_watermark:enabled},{onError:e=>toast.error(e.message)});
 const [compact,setCompact]=useState(false);
 useEffect(()=>{const media=window.matchMedia("(max-width:700px)");const update=()=>setCompact(media.matches);update();media.addEventListener("change",update);return()=>media.removeEventListener("change",update);},[]);
 const menuClass = `revival-account-menu revival-reference-menu ${dark ? "dark" : ""}`;
 return <div className="sidebar-bottom"><div className="profile-row">
 <Link to="/dashboard/profile" className="profile-button" onClick={onNavigate} aria-label="Your profile"><img className="avatar" src={avatar} alt="" width={36} height={36}/><span><strong>{name || email.split("@")[0] || "Your account"}</strong><small>{plan}</small></span></Link>
 <DropdownMenu modal={false}><DropdownMenuTrigger asChild><button className="icon-button" aria-label="Open account settings" title="Settings"><SettingsGearIcon size={18} strokeWidth={1.5}/></button></DropdownMenuTrigger>
 <DropdownMenuContent side={compact ? "top" : "right"} align="end" sideOffset={12} avoidCollisions={compact} className={menuClass}>
 <DropdownMenuLabel>Account</DropdownMenuLabel>
 <DropdownMenuItem asChild><Link to="/dashboard/profile" onClick={onNavigate}><UserRound/>Personal</Link></DropdownMenuItem>
 <DropdownMenuItem asChild><Link to="/dashboard/usage" onClick={onNavigate}><Clock3/>Usage limits</Link></DropdownMenuItem>
 <DropdownMenuItem asChild><Link to="/dashboard/billing" onClick={onNavigate}><Info/>Manage subscription</Link></DropdownMenuItem>
 <DropdownMenuLabel>Preferences</DropdownMenuLabel>
 <DropdownMenuItem asChild><Link to="/dashboard/settings" onClick={onNavigate}><SlidersHorizontal/>General</Link></DropdownMenuItem>
 <DropdownMenuItem asChild><Link to="/dashboard/personal-intelligence" onClick={onNavigate}><CircleUserRound/>Personal Intelligence</Link></DropdownMenuItem>
 <DropdownMenuItem asChild><Link to="/dashboard/security" onClick={onNavigate}><ShieldCheck/>Security</Link></DropdownMenuItem>
 <DropdownMenuSub><DropdownMenuSubTrigger>{dark ? <Moon/> : <Sun/>}Theme</DropdownMenuSubTrigger><DropdownMenuSubContent className={menuClass}><DropdownMenuItem onSelect={() => saveSiteTheme("light")}><Sun/>Light</DropdownMenuItem><DropdownMenuItem onSelect={() => saveSiteTheme("dark")}><Moon/>Dark</DropdownMenuItem></DropdownMenuSubContent></DropdownMenuSub>
 <DropdownMenuItem asChild><Link to="/dashboard/task-settings" onClick={onNavigate}><TaskSettingsIcon/>Task settings</Link></DropdownMenuItem>
 <DropdownMenuItem asChild><Link to="/dashboard/browser" onClick={onNavigate}><Globe2/>Browser</Link></DropdownMenuItem>
 <DropdownMenuSub><DropdownMenuSubTrigger disabled={!user||query.isPending||query.isError||mutation.isPending}><Images/>Media watermark</DropdownMenuSubTrigger><DropdownMenuSubContent className={menuClass} aria-label="Media watermark"><DropdownMenuItem onSelect={()=>setWatermark(true)} aria-label="Watermark On"><Circle/>On{preferences.media_watermark&&<Check className="ml-auto"/>}</DropdownMenuItem><DropdownMenuItem onSelect={()=>setWatermark(false)} aria-label="Watermark Off"><Circle/>Off{!preferences.media_watermark&&<Check className="ml-auto"/>}</DropdownMenuItem></DropdownMenuSubContent></DropdownMenuSub>

 <DropdownMenuItem onSelect={onShortcuts}><Keyboard/>Keyboard shortcuts<span className="shortcut">Ctrl+/</span></DropdownMenuItem>
 <DropdownMenuLabel>Data &amp; privacy</DropdownMenuLabel>
 <DropdownMenuItem asChild><Link to="/dashboard/documents" onClick={onNavigate}><FileCheck2/>Documents</Link></DropdownMenuItem>
 <DropdownMenuItem asChild><Link to="/dashboard/public-links" onClick={onNavigate}><Link2/>Your public links</Link></DropdownMenuItem>
 <DropdownMenuSub><DropdownMenuSubTrigger><CircleHelp/>Help</DropdownMenuSubTrigger><DropdownMenuSubContent className={menuClass}><DropdownMenuItem asChild><Link to="/dashboard/assistant-help" onClick={onNavigate}><CircleHelp/>Help Center</Link></DropdownMenuItem><DropdownMenuItem asChild><Link to="/privacy" onClick={onNavigate}><Settings2/>Privacy</Link></DropdownMenuItem></DropdownMenuSubContent></DropdownMenuSub>
 <DropdownMenuItem onSelect={onSignOut}><LogOut/>Sign out</DropdownMenuItem>
 </DropdownMenuContent></DropdownMenu></div></div>;
}
