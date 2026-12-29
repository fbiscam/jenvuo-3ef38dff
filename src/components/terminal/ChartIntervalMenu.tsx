import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type Interval = { key: string; label: string };

export function ChartIntervalMenu({ timeframe, timeframes, onChange, theme, triggerClassName }: {
  timeframe: Interval;
  timeframes: Interval[];
  onChange: (item: Interval) => void;
  theme: "light" | "dark";
  triggerClassName: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label="Chart timeframe" title="Chart timeframe" className={cn(triggerClassName, "px-2 font-semibold text-foreground")}>
          {timeframe.key.endsWith("d") ? timeframe.key.toUpperCase() : timeframe.key}
          <ChevronDown className="h-3 w-3 opacity-70" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="start" aria-label="Chart interval" data-chart-theme={theme} className={cn("terminal-timeframe-menu w-[316px] max-w-[calc(100vw-24px)] max-h-[min(70vh,560px)] overflow-y-auto rounded-xl p-3 font-sans", theme === "dark" && "dark terminal-dark")}>
        {([['m', 'Minutes'], ['h', 'Hours'], ['d', 'Days']] as const).map(([suffix, title]) => {
          const items = timeframes.filter((item) => item.key.endsWith(suffix));
          return items.length ? (
            <section key={suffix} aria-label={title} className="mb-4 last:mb-0">
              <h3 className="mb-2 text-[10px] font-normal uppercase tracking-wide text-muted-foreground">{title}</h3>
              <div className="grid grid-cols-4 gap-1.5">
                {items.map((item) => (
                  <button key={item.key} type="button" aria-pressed={item.key === timeframe.key} onClick={() => { onChange(item); setOpen(false); }} className={cn("h-8 rounded-lg border border-border text-[12px] transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring", item.key === timeframe.key ? "terminal-interval-selected font-semibold" : "bg-transparent text-foreground")}>
                    {suffix === "d" ? item.key.toUpperCase() : item.key}
                  </button>
                ))}
              </div>
            </section>
          ) : null;
        })}
      </PopoverContent>
    </Popover>
  );
}