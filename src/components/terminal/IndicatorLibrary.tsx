import { useCallback, useEffect, useState } from "react";
import { Activity, Check, ChevronLeft, ChevronRight, Layers, Search, Star, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { SmcToggles } from "@/lib/chart/smc-overlay";
import { INDICATOR_LIST, type IndicatorId } from "./indicator-specs";
import { EXTRA_SPECS } from "./indicator-specs-extra";

const EXTRA_IDS = new Set(EXTRA_SPECS.map((s) => s.id));

type Category = "Technicals" | "Anti-fakeout" | "SMC Concepts" | "ICT" | "Strategies" | "Favorites";
type Overlay = { key: keyof SmcToggles; label: string; hint: string; locked: boolean; available: boolean; active: boolean };
type Props = {
  open: boolean; onOpenChange: (open: boolean) => void; theme: "light" | "dark";
  indicators: IndicatorId[]; onToggle: (id: IndicatorId) => void;
  overlays: Overlay[]; onOverlayToggle: (key: keyof SmcToggles) => void;
  onDefaults: () => void;
  locked?: boolean;
};
const FAVORITES_KEY = "jenvu:terminal:indicator-favorites:v1";
const GROUPS: { label: string; items: Category[] }[] = [
  { label: "Personal", items: ["Favorites"] },
  { label: "Built-in", items: ["Technicals", "Anti-fakeout"] },
  { label: "Smart money", items: ["SMC Concepts", "ICT", "Strategies"] },
];

export function IndicatorLibrary({ open, onOpenChange, theme, indicators, onToggle, overlays, onOverlayToggle, onDefaults, locked = false }: Props) {
  const [category, setCategory] = useState<Category>("Technicals");
  const [search, setSearch] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [kind, setKind] = useState<"All" | "Indicators" | "Strategies">("All");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(7);
  const measureRows = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const observer = new ResizeObserver(() => {
      setPageSize(Math.max(1, Math.floor((node.clientHeight - 40) / 36)));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]");
      if (Array.isArray(saved)) setFavorites(saved.filter((v): v is string => typeof v === "string"));
    } catch { /* storage unavailable */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites)); } catch { /* storage unavailable */ }
  }, [favorites, ready]);
  const rows = [
    ...INDICATOR_LIST.map((spec) => ({ id: spec.id, name: spec.name, hint: spec.description, category: (EXTRA_IDS.has(spec.id) ? "Anti-fakeout" : "Technicals") as Category, active: indicators.includes(spec.id), locked, available: true, toggle: () => onToggle(spec.id) })),
    ...overlays.map((item) => ({ id: `smc:${item.key}`, name: item.label, hint: item.hint, category: (item.key === "sdStrategy" || item.key === "sdHistory" || item.key === "priceAction" || item.key === "swingSweep" || item.key === "swingBreak" ? "Strategies" : item.key === "freshFvg" || item.key === "orderBlocks" || item.key === "liquidity" || item.key === "sweeps" ? "ICT" : "SMC Concepts") as Category, active: item.active, locked: item.locked, available: item.available, toggle: () => onOverlayToggle(item.key) })),
  ];
  const query = search.trim().toLowerCase();
  const visible = rows.filter((r) => query ? `${r.name} ${r.hint} ${r.category}`.toLowerCase().includes(query) : category === "Favorites" ? favorites.includes(r.id) : category === "SMC Concepts" ? r.category !== "Technicals" && r.category !== "Anti-fakeout" : r.category === category);
  const filtered = visible.filter((row) => kind === "All" || (kind === "Strategies" ? row.category === "Strategies" : row.category !== "Strategies"));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages - 1);
  const pageRows = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  useEffect(() => { setPage(0); }, [category, search, kind, pageSize]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent overlayClassName="terminal-indicator-backdrop" aria-describedby="indicator-library-description" className={cn("terminal-indicator-library flex h-[min(640px,calc(100dvh-2rem))] w-[calc(100vw-1rem)] max-w-[840px] flex-col gap-0 overflow-hidden rounded-xl border-border bg-background p-0 text-foreground font-sans", theme === "dark" && "dark terminal-dark")}>
        <div className="px-5 pb-4 pt-5">
          <DialogTitle className="pr-9 text-lg font-semibold leading-7 tracking-normal sm:text-xl">Indicators, metrics, and strategies</DialogTitle>
          <DialogDescription id="indicator-library-description" className="sr-only">Jenvu chart indicators and smart-money overlays</DialogDescription>
          <div className="relative mt-4">
            <Search className="absolute left-3.5 top-3 h-[18px] w-[18px] text-muted-foreground" />
            <Input aria-label="Search indicators" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} className="h-[42px] rounded-lg border-border pl-11 text-[15px] font-normal shadow-none" />
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <nav aria-label="Indicator categories" className="flex shrink-0 flex-wrap gap-1 border-b border-border px-3 pb-3 sm:w-[220px] sm:flex-col sm:flex-nowrap sm:gap-0 sm:border-b-0 sm:px-5 sm:pr-0">
            {GROUPS.map((group) => (
              <div key={group.label} className="contents sm:flex sm:shrink-0 sm:flex-col sm:gap-0.5 sm:pb-3">
                <p className="hidden px-3 pb-1.5 pt-1 text-[11px] uppercase tracking-wide text-muted-foreground sm:block">{group.label}</p>
                {group.items.map((name) => {
                  const Icon = name === "Favorites" ? Star : name === "Technicals" || name === "Anti-fakeout" ? Activity : name === "Strategies" ? TrendingUp : Layers;
                  return <Button key={name} variant="ghost" onClick={() => { setCategory(name); setSearch(""); setKind("All"); }} aria-pressed={category === name && !query} className={cn("h-8 shrink-0 justify-start gap-2 rounded-lg px-2 text-xs font-normal sm:h-10 sm:gap-3 sm:px-3 sm:text-sm", category === name && !query && "bg-accent font-medium text-accent-foreground")}><Icon />{name}</Button>;
                })}
              </div>
            ))}
          </nav>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-3 pb-3 sm:px-5">
            <div aria-label="Indicator types" className="flex h-10 shrink-0 items-start gap-1">
              {(["All", "Indicators", "Strategies"] as const).map((item) => <Button key={item} variant={kind === item ? "default" : "secondary"} size="sm" aria-pressed={kind === item} onClick={() => setKind(item)} className="h-7 rounded-full px-3 text-xs font-normal">{item}</Button>)}
            </div>
            <div ref={measureRows} data-testid="indicator-results" className="min-h-0 flex-1 overflow-hidden">
            <div className="flex h-10 items-center gap-1 text-[11px] uppercase tracking-wide text-muted-foreground">
              <span className="w-8 shrink-0" />
              <span className="min-w-0 flex-1 px-2 sm:flex-[1.1]">{query ? "Search results" : "Name"}</span>
              <span className="hidden min-w-0 flex-1 px-2 sm:block">About</span>
              <span className="w-5 shrink-0 text-right">{filtered.length}</span>
            </div>
            {filtered.length === 0 && <p className="px-2 py-3 text-sm text-muted-foreground">{category === "Favorites" && !query ? "No favorites yet." : "No matching indicators."}</p>}
            {pageRows.map((row) => <div key={row.id} className="flex h-9 min-w-0 items-center gap-1 rounded-md hover:bg-accent/60">
              <Button variant="ghost" size="icon-sm" aria-label={`${favorites.includes(row.id) ? "Unfavorite" : "Favorite"} ${row.name}`} aria-pressed={favorites.includes(row.id)} onClick={() => setFavorites((cur) => cur.includes(row.id) ? cur.filter((id) => id !== row.id) : [...cur, row.id])} className="shrink-0 text-muted-foreground"><Star className={cn(favorites.includes(row.id) && "fill-current text-foreground")} /></Button>
              <Button variant="ghost" aria-pressed={row.active} disabled={row.locked || !row.available} onClick={row.toggle} className="h-9 min-w-0 flex-1 justify-start gap-0 whitespace-nowrap px-0 py-0 text-left font-normal hover:bg-transparent">
                <span title={row.name} className={cn("min-w-0 flex-1 truncate px-2 text-sm sm:flex-[1.1]", row.active && "font-medium")}>{row.name}</span>
                <span title={!row.available ? "Available on supported timeframes" : row.locked ? "Daily Terminal hours unavailable" : row.hint} className="hidden min-w-0 flex-1 truncate px-2 text-[13px] text-muted-foreground sm:block">{!row.available ? "Available on supported timeframes" : row.locked ? "Daily Terminal hours unavailable" : row.hint}</span>
                <span className="flex w-5 shrink-0 justify-end pr-1">{row.active && <Check />}</span>
              </Button>
            </div>)}
            </div>
            <div aria-label="Indicator pages" className="flex h-9 shrink-0 items-center justify-end gap-2 text-xs text-muted-foreground">
              <span aria-live="polite">{currentPage + 1} / {pages}</span>
              <Button variant="ghost" size="icon-sm" aria-label="Previous indicators" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft /></Button>
              <Button variant="ghost" size="icon-sm" aria-label="Next indicators" disabled={currentPage === pages - 1} onClick={() => setPage(currentPage + 1)}><ChevronRight /></Button>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-5 py-3 text-xs text-muted-foreground"><span>{indicators.length} selected</span><Button variant="secondary" size="sm" className="font-normal" disabled={locked} onClick={onDefaults}>Restore defaults</Button></div>
      </DialogContent>
    </Dialog>
  );
}