import { useRef, useState } from "react";
import { ChevronDown, Pencil } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type Interval = { key: string; label: string };

export function matchesInterval(item: Interval, search: string): boolean {
  const query = search.trim().toLowerCase().replace(/\s+/g, "");
  return !query || item.key.toLowerCase().includes(query) || item.label.toLowerCase().replace(/\s+/g, "").includes(query);
}

export function ChartIntervalMenu({ timeframe, timeframes, onChange, theme, triggerClassName }: {
  timeframe: Interval;
  timeframes: Interval[];
  onChange: (item: Interval) => void;
  theme: "light" | "dark";
  triggerClassName: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const filtered = timeframes.filter((item) => matchesInterval(item, search));
  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); setSearch(""); }}>
      <PopoverTrigger asChild>
        <button type="button" aria-label="Chart timeframe" title="Chart timeframe" className={cn(triggerClassName, "px-2 font-semibold text-foreground")}>
          {timeframe.key.endsWith("d") ? timeframe.key.toUpperCase() : timeframe.key}
          <ChevronDown className="h-3 w-3 opacity-70" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="start" aria-label="Chart interval" data-chart-theme={theme} onOpenAutoFocus={(event) => { event.preventDefault(); inputRef.current?.focus(); }} className={cn("terminal-timeframe-menu w-[316px] max-w-[calc(100vw-24px)] max-h-[min(70vh,560px)] overflow-y-auto rounded-xl p-3 font-sans", theme === "dark" && "dark terminal-dark")}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold">Chart interval</h2>
          <button type="button" aria-label="Search chart intervals" onClick={() => inputRef.current?.focus()} className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>
        <input ref={inputRef} aria-label="Search chart intervals" placeholder="Search: 5m, 2h, 1D" value={search} onChange={(event) => setSearch(event.target.value)} className="mb-4 h-9 w-full rounded-lg border border-border bg-transparent px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        {([['m', 'Minutes'], ['h', 'Hours'], ['d', 'Days']] as const).map(([suffix, title]) => {
          const items = filtered.filter((item) => item.key.endsWith(suffix));
          return items.length ? (
            <section key={suffix} aria-label={title} className="mb-4 last:mb-0">
              <h3 className="mb-2 text-[10px] font-normal uppercase tracking-wide text-muted-foreground">{title}</h3>
              <div className="grid grid-cols-4 gap-1.5">
                {items.map((item) => (
                  <button key={item.key} type="button" aria-pressed={item.key === timeframe.key} onClick={() => { onChange(item); setOpen(false); setSearch(""); }} className={cn("h-8 rounded-lg border border-border text-[12px] transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring", item.key === timeframe.key ? "terminal-interval-selected font-semibold" : "bg-transparent text-foreground")}>
                    {suffix === "d" ? item.key.toUpperCase() : item.key}
                  </button>
                ))}
              </div>
            </section>
          ) : null;
        })}
        {!filtered.length && <p role="status" className="py-3 text-center text-[12px] text-muted-foreground">No supported interval found.</p>}
      </PopoverContent>
    </Popover>
  );
}