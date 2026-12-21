import { Link } from "@tanstack/react-router";
import { ChartNoAxesCombined, LifeBuoy, LogOut, Moon, Settings, Sun } from "lucide-react";
import { SETTINGS_PAGES } from "@/components/settings/SettingsNav";
import { saveSiteTheme } from "@/lib/site-theme";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function RevivalAccountMenu({ name, email, avatar, dark, onSignOut, onNavigate }: {
  name: string; email: string; avatar: string; dark: boolean; onSignOut: () => void; onNavigate: () => void;
}) {
  return (
    <div className="sidebar-bottom">
      <div className="profile-row">
        <Link to="/dashboard/profile" className="profile-button" onClick={onNavigate}><img className="avatar" src={avatar} alt="" width={28} height={28} /><span><strong>{name || email.split("@")[0] || "Your account"}</strong><small>Jenvu</small></span></Link>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button className="icon-button" type="button" aria-label="Open account settings"><Settings size={18} /></button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" sideOffset={10} className={`revival-account-menu ${dark ? "dark" : ""}`}>
          <DropdownMenuLabel>{email || "Your account"}</DropdownMenuLabel>
          <DropdownMenuItem asChild><Link to="/dashboard/usage" onClick={onNavigate}><ChartNoAxesCombined />Usage</Link></DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel><span className="inline-flex items-center gap-2"><Settings size={14} />Settings</span></DropdownMenuLabel>
          {SETTINGS_PAGES.map(({ to, label, icon: Icon }) => <DropdownMenuItem key={to} asChild><Link to={to as "/dashboard"} onClick={onNavigate}><Icon />{label}</Link></DropdownMenuItem>)}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => saveSiteTheme(dark ? "light" : "dark")}>{dark ? <Sun /> : <Moon />}{dark ? "Light theme" : "Dark theme"}</DropdownMenuItem>
          <DropdownMenuItem asChild><Link to="/help" onClick={onNavigate}><LifeBuoy />Help Center</Link></DropdownMenuItem>
          <DropdownMenuItem onSelect={onSignOut}><LogOut />Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      </div>
    </div>
  );
}