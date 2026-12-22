import { advanceBreakeven } from "@/lib/chart/breakeven";
import { bidAsk } from "@/lib/chart/demo-trading";
import { createPortal } from "react-dom";
import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity,
  Search,
  Plus,
  Play,
  CandlestickChart,
  LineChart,
  AlignJustify,
  ArrowUpRight,
  Camera,
  Circle,
  Eye,
  EyeOff,
  Magnet,
  Maximize2,
  Minimize2,
  Minus,
  MousePointer2,
  MoveUpRight,
  RectangleHorizontal,
  RotateCcw,
  SeparatorVertical,
  Trash2,
  TrendingUp,
  Type,
  X,
  type LucideIcon,
} from "lucide-react";
import { getTerminalChart } from "@/lib/gold-analysis.functions";
import { TvArrow, TvCircle, TvCross, TvEye, TvEyeOff, TvFib, TvHLine, TvMagnet, TvRay, TvRect, TvText, TvTrash, TvTrend, TvVLine } from "./tv-tool-icons";
import { cn } from "@/lib/utils";
import { FullscreenNotice } from "./FullscreenNotice";
import { exitAlertKey, playExitAlert, shouldSoundExit } from "@/lib/chart/exit-alert";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarRange, ChevronDown, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";

/** TradingView-style quick ranges in the chart's bottom bar (each picks a timeframe). */
const RANGE_BUTTONS = [
  { key: "1d", label: "1D" },
  { key: "5d", label: "5D" },
  { key: "1m", label: "1M" },
  { key: "3m", label: "3M" },
  { key: "6m", label: "6M" },
  { key: "ytd", label: "YTD" },
  { key: "1y", label: "1Y" },
  { key: "5y", label: "5Y" },
  { key: "all", label: "All" },
] as const;

function UtcClock() {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const tick = () => setNow(new Date().toISOString().slice(11, 19));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="ml-auto font-mono text-[13px] tabular-nums text-foreground">{now ? `${now} UTC` : ""}</span>;
}
import { useStrategyAccess } from "./useStrategyAccess";

import { LOCKED_STRATEGY_KEYS } from "@/lib/strategy-access";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { IndicatorLibrary } from "./IndicatorLibrary";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DRAWING_COLORS, TOOL_LABELS, type Drawing, type DrawingTool } from "@/lib/chart/drawings";
import type { OhlcvBar } from "@/lib/chart/indicators";
import { runJenvuScript, type ScriptResult } from "@/lib/chart/jenvu-script";
import { computeSmcOverlay, DEFAULT_SMC, type SmcToggles } from "@/lib/chart/smc-overlay";
import { projectNextCandles } from "@/lib/chart/projection";
import { RVOL_LABEL, formatVolume, relativeVolume, rvolLevel, volumeSplit } from "@/lib/chart/relative-volume";
import { ChartCanvas, type ChartCanvasHandle } from "./ChartCanvas";
import { INDICATOR_LIST, buildIndicatorSeries, isIndicatorId, type IndicatorId } from "./indicator-specs";
import { ScriptPanel, type SavedScript } from "./ScriptPanel";
import { buildChartContext } from "./chart-context";
import { PERIOD_TIMEFRAME, TerminalPeriodReturns, TerminalSymbolHeader, TerminalTabBody, type MarketTab } from "./TerminalMarketTabs";
import { DemoTradingPanel, OrderTicket, PaperTradingPanel, QuickTradeButtons, useDemoTrading } from "./DemoTradingPanel";
import { positionPnl, type DemoSide } from "@/lib/chart/demo-trading";
import { buildLiveBars, liveStreamMatchesHistory, reconcileLiveBars } from "@/lib/chart/live-candle";
import { candleChange } from "@/lib/chart/presentation";
import { stabilizeGoldBars } from "@/lib/chart/stable-gold-bars";
import { lockClosedBars } from "@/lib/chart/closed-bar-lock";
import { SWING_STRATEGY_TIMEFRAMES, STRICT_SWING_CONFIRMATION_SECONDS, CONFIRMATION_ENTRY_TIMEFRAMES, CONFIRMATION_ENTRY_HINT, withoutSwingTrade } from "@/lib/chart/swing-strategy-policy";
import { DEFAULT_TERMINAL_INDICATORS, DEFAULT_TERMINAL_TIMEFRAME } from "./terminal-defaults";
import { sessionBucketMs } from "@/lib/chart/session-buckets";
import { useLivePriceStream } from "@/hooks/useLivePriceStream";
import { isMarketClosed } from "@/lib/signals/qualification";
import { AssetLogo, CHART_ASSETS, assetInfo, hasWeekendClose, type ChartAsset } from "./terminal-assets";



// Buyer/seller pressure is shown on every chart timeframe.
const PRESSURE_TIMEFRAMES = { has: (_key: string) => true };
/** Zone + FVG strategy (zones, their FVG, Entry/SL/TP) and its menu switch exist only on these timeframes. */
const SD_ZONE_TIMEFRAMES = new Set(["1m", "3m", "5m", "10m", "15m", "30m", "45m", "1h", "2h", "3h", "4h", "6h", "12h", "1d"]);
/** "Previous zones & FVG" (last 10 strategy zones) and its switch: 15m and higher only. */
const SD_HISTORY_TIMEFRAMES = new Set(["15m", "30m", "45m", "1h", "2h", "3h", "4h", "6h", "12h", "1d"]);
/** Swing price action, fresh swing sweep and liquidity sweeps: 1H, 2H, 4H and 1D only (lower timeframes are too noisy). */
const SWING_BREAK_TIMEFRAMES = SWING_STRATEGY_TIMEFRAMES;
const SWING_SWEEP_TIMEFRAMES = new Set(["45m", "1h", "2h", "3h", "4h", "6h", "12h", "1d"]);
const LOCKED_TOGGLE_KEYS = new Set<string>(LOCKED_STRATEGY_KEYS);

const MemoChart = memo(ChartCanvas);

const DRAWINGS_KEY = "jenvu:terminal:drawings:v1";
const INDICATORS_KEY = "jenvu:terminal:indicators:v1";
const SMC_KEY = "jenvu:terminal:smc:v1";
const SCRIPTS_KEY = "jenvu:terminal:scripts:v1";
const DRAWINGS_VISIBLE_KEY = "jenvu:terminal:drawings-visible:v1";

function PositionToolIcon({ side }: { side: "long" | "short" }) {
  const isLong = side === "long";
  // TradingView-style position icon: two anchored target/stop rails, an
  // entry rail, and a clear "L" / "S" letter between them.
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="4.5" cy="4" r="2" />
      <path d="M6.5 4H21" />
      <circle cx="4.5" cy="20" r="2" />
      <path d="M6.5 20H21" />
      {isLong ? (
        <>
          <path d="M12 7.5v5h4" />
          <path d="M6 15.5h15" />
        </>
      ) : (
        <>
          <path d="M6 8.5h15" />
          <path d="M16 11.6c-.5-.7-1.3-1.1-2.2-1.1-1.2 0-2.1.6-2.1 1.5 0 2 4.5 1 4.5 3.1 0 .9-.9 1.6-2.2 1.6-1 0-1.9-.4-2.4-1.1" />
        </>
      )}
    </svg>
  );
}

export type TimeframeOption = { key: string; label: string };

export type JenvuChartHandle = {
  /** JPEG data URL of the chart including overlays and drawings. */
  snapshot: () => string | null;
  /** Exact text description of the chart state for the AI desk. */
  describe: () => string;
  hasDrawings: () => boolean;
  /** Turn one indicator on/off (used by Ask Jenvu chat commands). Returns false for unknown ids. */
  setIndicator: (id: string, on: boolean) => boolean;
};

type Props = {
  timeframes: TimeframeOption[];
  timeframe: TimeframeOption;
  onTimeframeChange: (tf: TimeframeOption) => void;
  rightSlot?: ReactNode;
  mobileNewsRow?: ReactNode;
  asset?: ChartAsset;
  onAssetChange?: (asset: ChartAsset) => void;
  theme?: "light" | "dark";
  /** Extra buttons placed at the bottom of the left side bar (e.g. Ask With AI). */
  railSlot?: ReactNode;
  /** Desktop trading layout: left order + account panel, positions under the chart. */
  sidePanelOpen?: boolean;
  /** Right column (market watch, technicals, risk); hidden while the AI desk is open. */
  rightPanelOpen?: boolean;
  onSidePanelOpenChange?: (open: boolean) => void;
};

const TOOLS: Array<{ id: DrawingTool; icon: LucideIcon | ((p: { className?: string }) => import("react").ReactElement); label: string }> = [
  { id: "cursor", icon: TvCross, label: "Cursor (Esc)" },
  { id: "trend", icon: TvTrend, label: TOOL_LABELS.trend },
  { id: "ray", icon: TvRay, label: TOOL_LABELS.ray },
  { id: "arrow", icon: TvArrow, label: TOOL_LABELS.arrow },
  { id: "hline", icon: TvHLine, label: TOOL_LABELS.hline },
  { id: "vline", icon: TvVLine, label: TOOL_LABELS.vline },
  { id: "rect", icon: TvRect, label: TOOL_LABELS.rect },
  { id: "circle", icon: TvCircle, label: TOOL_LABELS.circle },
  { id: "fib", icon: TvFib, label: TOOL_LABELS.fib },
  { id: "text", icon: TvText, label: TOOL_LABELS.text },
];

const SMC_LABELS: Array<{ key: keyof SmcToggles; label: string; hint: string }> = [
  { key: "pressure", label: "Buyer / seller pressure", hint: "Percentages and confirmed levels" },
  { key: "priceAction", label: "Swing price action", hint: "Pattern + buyers / sellers each" },
  { key: "simpleSwings", label: "High / Low (Swings)", hint: "Simple wick-aligned HH / HL / LH / LL labels only; no lines or trade plan" },
  { key: "swingSweep", label: "Fresh sweep (30M / 1H–1D)", hint: "Did the fresh high / low sweep \n" },
  { key: "breaks", label: "BOS / CHoCH", hint: "Confirmed close-through breaks" },
  { key: "sdStrategy", label: "Zone + FVG strategy", hint: "Supply / demand zones, their FVG" },
  { key: "sdHistory", label: "Previous zones & FVG", hint: "Last 10 supply / demand zones\u00a0" },
  { key: "sweeps", label: "Liquidity sweeps", hint: "EQH / EQL pools, next sweep target" },
  { key: "liquidity", label: "Liquidity", hint: "Nearest buy-side / sell-side pools" },
  { key: "freshFvg", label: "Fresh FVG", hint: "Bullish / bearish fair value gaps" },
  { key: "orderBlocks", label: "Order blocks", hint: "Strict demand / supply blocks" },
];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The chart must remain usable when browser storage is full, disabled, or
    // restricted. The current in-memory setup remains active for this visit.
  }
}

function ToolButton({
  active,
  label,
  onClick,
  children,
  disabled,
}: {
  active?: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
        <button
          type="button"
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onClick={onClick}
          className={cn(
            "terminal-drawing-tool flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40 [&>svg]:h-[24px] [&>svg]:w-[24px]",
            active && "bg-accent text-foreground ring-1 ring-border",
          )}
        >
          {children}
        </button>
  );
}

export const JenvuChartWorkspace = forwardRef<JenvuChartHandle, Props>(function JenvuChartWorkspace(
  { timeframes, timeframe, onTimeframeChange, rightSlot, mobileNewsRow, asset = "XAUUSD", onAssetChange, theme = "light", railSlot, sidePanelOpen = false, rightPanelOpen = sidePanelOpen, onSidePanelOpenChange },
  ref,
) {
  const fetchChart = useServerFn(getTerminalChart);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<ChartCanvasHandle | null>(null);
  const [ready, setReady] = useState(false);
  // Phones only: drawing tools stay hidden until opened from the top bar.
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [indicatorLibraryOpen, setIndicatorLibraryOpen] = useState(false);
  const [indicators, setIndicators] = useState<IndicatorId[]>([...DEFAULT_TERMINAL_INDICATORS]);
  const [smcToggles, setSmcToggles] = useState<SmcToggles>(DEFAULT_SMC);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [drawingsVisible, setDrawingsVisible] = useState(true);
  const [scripts, setScripts] = useState<SavedScript[]>([]);
  const [scriptPanelOpen, setScriptPanelOpen] = useState(false);
  // Script now opens from the Jenvu Script button in the dashboard top bar.
  useEffect(() => {
    const toggle = () => setScriptPanelOpen((v) => !v);
    window.addEventListener("jenvu:terminal-script", toggle);
    return () => window.removeEventListener("jenvu:terminal-script", toggle);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("jenvu:terminal-script-state", { detail: { open: scriptPanelOpen } }));
  }, [scriptPanelOpen]);
  const [tool, setTool] = useState<DrawingTool>("cursor");
  const [color, setColor] = useState(DRAWING_COLORS[0]);
  const [magnet, setMagnet] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectedId = selectedIds[0] ?? null;
  const setSelectedId = (id: string | null) => setSelectedIds(id ? [id] : []);
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null);
  const [noteRequest, setNoteRequest] = useState<{ complete: (text: string) => void } | null>(null);
  const [noteText, setNoteText] = useState("");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [ticketSide, setTicketSide] = useState<DemoSide | null>(null);
  const [paperOpen, setPaperOpen] = useState(false);
  // The Terminal uses candles only (the Line/area switch was removed).
  const [chartStyle,setChartStyle]=useState<"candles"|"area">("candles");
  const [chartTabs,setChartTabs]=useState<ChartAsset[]>(["XAUUSD","BTCUSD"]);
  const [symbolSearch,setSymbolSearch]=useState("");
  const [replayIndex,setReplayIndex]=useState<number|null>(null);
  useEffect(()=>{setReplayIndex(null);setChartTabs(t=>t.includes(asset)?t:[...t,asset]);},[asset,timeframe.key]);
  const [marketTab, setMarketTab] = useState<MarketTab>("overview");
  const [tfMenuOpen, setTfMenuOpen] = useState(false);
  const [mobileTfMenuOpen, setMobileTfMenuOpen] = useState(false);
  // Desktop chart toolbar is rendered into the dashboard top bar (in place of the old price strip).
  const [toolbarHost, setToolbarHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setToolbarHost(document.getElementById("terminal-toolbar-slot"));
  }, []);
  // Demo trading: order ticket, positions on the chart and the paper panel. Opened from the side panel.
  const demoTradingEnabled = true;
  // On-chart quick BUY/SELL buttons stay off; trading starts from the side panel.
  const chartQuickButtons = false as boolean;

  useEffect(() => {
    if (!fullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const exitOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('[role="alertdialog"], [role="dialog"]')) setFullscreen(false);
    };
    window.addEventListener("keydown", exitOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", exitOnEscape);
    };
  }, [fullscreen]);

  function toggleFullscreen() {
    setFullscreen((current) => !current);
  }

  // Load saved chart state once. `ready` is React state (not a ref) so the
  // save effects below only run on the render AFTER saved values are applied —
  // otherwise the initial defaults overwrite the user's saved setup on mount
  // (and React StrictMode's double-mount then reads those defaults back).
  useEffect(() => {
    const savedDrawings = readJson<Drawing[]>(DRAWINGS_KEY, []);
    if (Array.isArray(savedDrawings)) setDrawings(savedDrawings.filter((d) => d && Array.isArray(d.points)));
    // `null` = never saved → keep defaults. An empty array means the user
    // removed every indicator on purpose, so respect it.
    const savedIndicators = readJson<unknown[] | null>(INDICATORS_KEY, null);
    if (Array.isArray(savedIndicators)) {
      const list = savedIndicators.filter(isIndicatorId);
      // One-time: switch the new RVOL volume indicator on for existing setups.
      const RVOL_INTRO_KEY = "jenvu:terminal:rvol-intro:v1";
      if (!readJson<boolean>(RVOL_INTRO_KEY, false)) {
        writeJson(RVOL_INTRO_KEY, true);
        if (!list.includes("rvol")) list.push("rvol");
      }
      setIndicators(list);
    }
    const savedSmc = readJson<Partial<SmcToggles> | null>(SMC_KEY, null);
    if (savedSmc && typeof savedSmc === "object") setSmcToggles({ ...DEFAULT_SMC, swingFvgs: true, ...savedSmc });
    const savedScripts = readJson<SavedScript[]>(SCRIPTS_KEY, []);
    if (Array.isArray(savedScripts)) {
      // Mother/Son strategy: keep only the IB markers, drop the Mother high/low lines.
      const MOTHER_LINE_RE = /^\s*(motherHigh|motherLow)\s*=.*$|^\s*plot\((motherHigh|motherLow)\b.*$/;
      setScripts(
        savedScripts.map((s) =>
          typeof s?.source === "string" && /motherHigh|motherLow/.test(s.source)
            ? { ...s, source: s.source.split("\n").filter((l) => !MOTHER_LINE_RE.test(l)).join("\n") }
            : s,
        ),
      );
    }
    const savedVisible = readJson<boolean | null>(DRAWINGS_VISIBLE_KEY, null);
    if (typeof savedVisible === "boolean") setDrawingsVisible(savedVisible);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) writeJson(DRAWINGS_KEY, drawings);
  }, [ready, drawings]);
  useEffect(() => {
    if (ready) writeJson(INDICATORS_KEY, indicators);
  }, [ready, indicators]);
  useEffect(() => {
    if (ready) writeJson(SMC_KEY, smcToggles);
  }, [ready, smcToggles]);
  useEffect(() => {
    if (ready) writeJson(SCRIPTS_KEY, scripts);
  }, [ready, scripts]);
  useEffect(() => {
    if (ready) writeJson(DRAWINGS_VISIBLE_KEY, drawingsVisible);
  }, [ready, drawingsVisible]);

  // Gold is closed Fri 21:00 → Sun 22:00 UTC. The candles already printed stay
  // on the chart, but nothing moves: no history polling and no live price.
  const goldClosed = hasWeekendClose(asset) && isMarketClosed(new Date());
  const chartQuery = useQuery({
    queryKey: ["terminal-chart", "trusted-gold-v2", asset, timeframe.key],
    // The authenticated route already guarantees a session. The server-function
    // middleware refreshes and attaches its token; checking getSession again here
    // created a race in newly opened Chrome profiles and left the query in error.
    queryFn: () => fetchChart({ data: { timeframe: timeframe.key, asset } }),
    // History refresh only; the forming candle follows the live price stream.
    // Every refresh is a paid server call, so 15s and paused when the tab is hidden.
    refetchInterval: goldClosed ? false : 15_000,
    // Only reuse the previous payload for the SAME pair and timeframe; showing
    // another timeframe's candles while switching made the chart look broken.
    placeholderData: (prev) =>
      prev && prev.timeframe === timeframe.key && (prev.asset === asset || (!prev.asset && asset === "XAUUSD")) ? prev : undefined,
    refetchIntervalInBackground: false,
    staleTime: 1000,
    retry: 4,
    retryDelay: (attempt) => Math.min(500 * 2 ** attempt, 4000),
  });

  const payload = chartQuery.data;
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible" && !goldClosed) void chartQuery.refetch();
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [goldClosed, chartQuery.refetch]);
  const pairLabel = assetInfo(asset).label;
  const showSmcPressure = smcToggles.pressure && PRESSURE_TIMEFRAMES.has(timeframe.key) && (asset === "XAUUSD" || asset === "BTCUSD");
  // One "Zone + FVG strategy" switch drives zones, their FVGs and Entry/SL/TP
  // together (15m/30m only); the saved switch stays as the user set it.
  // Plan strategies (Fresh sweep, Swing price action, Zone + FVG) stay locked
  // unless the server says the account has a plan or a running Pro trial.
  const wantsZones = (smcToggles.sdStrategy ?? true) && SD_ZONE_TIMEFRAMES.has(timeframe.key);
  const wantsSwingSweep = (smcToggles.swingSweep ?? true) && (timeframe.key === "30m" || SWING_SWEEP_TIMEFRAMES.has(timeframe.key));
  const wantsPriceAction = (smcToggles.priceAction ?? true) && (timeframe.key === "30m" || SWING_SWEEP_TIMEFRAMES.has(timeframe.key));
  // Confirmation entry follows the PA / Sweep switches; no separate menu item.
  const wantsSwingBreak = CONFIRMATION_ENTRY_TIMEFRAMES.has(timeframe.key) && (wantsPriceAction || wantsSwingSweep);
  const strategyAccess = useStrategyAccess(true);
  const strategiesUnlocked = strategyAccess.allowed;
  const chartSmcToggles = useMemo<SmcToggles>(() => {
    if (!strategiesUnlocked) return Object.fromEntries(Object.keys(smcToggles).map(key => [key, false])) as SmcToggles;
    const zonesOn = wantsZones && strategiesUnlocked;
    const historyOn = (smcToggles.sdHistory ?? false) && SD_HISTORY_TIMEFRAMES.has(timeframe.key) && strategiesUnlocked;
    return withoutSwingTrade({ ...smcToggles, structure: true, sdZones: zonesOn, sdStrategy: zonesOn, sdHistory: historyOn, sdPlan: true, swingSweep: wantsSwingSweep && strategiesUnlocked, sweeps: (smcToggles.sweeps ?? true) && SWING_SWEEP_TIMEFRAMES.has(timeframe.key), priceAction: wantsPriceAction && strategiesUnlocked, swingPlan: false, swingBreak: wantsSwingBreak && strategiesUnlocked, earlyEntry: false }, wantsSwingBreak && strategiesUnlocked);
  }, [smcToggles, timeframe.key, wantsZones, wantsSwingSweep, wantsPriceAction, wantsSwingBreak, strategiesUnlocked]);
  // Keep the last non-empty history for this pair/timeframe so a failed or
  // empty poll never blanks the chart.
  const lastGoodBarsRef = useRef<{ key: string; bars: OhlcvBar[] } | null>(null);
  const rawBars: OhlcvBar[] = useMemo(() => {
    const key = `${asset}:${timeframe.key}:${payload?.provider ?? ""}`;
    // Gold feed trades 24/7, but real gold is shut Fri 21:00 → Sun 22:00 UTC.
    // Drop candles that open inside that window so the chart matches TradingView.
    const fed = payload?.bars ?? [];
    const next = hasWeekendClose(asset) ? fed.filter((b) => !isMarketClosed(new Date(Number(b.time) * 1000))) : fed;
    if (next.length) {
      const previous = lastGoodBarsRef.current?.key === key ? lastGoodBarsRef.current.bars : [];
      const step = payload?.stepSeconds ?? 1800;
      const now = payload?.serverTime ?? Date.now();
      const scaled = asset === "XAUUSD" && payload?.provider !== "Twelve Data"
        ? stabilizeGoldBars(previous, next, step, now)
        : next;
      // Closed candles keep their colour across refreshes (tiny revisions ignored).
      const stable = lockClosedBars(previous, scaled, step, now);
      lastGoodBarsRef.current = { key, bars: stable };
      return stable;
    }
    return lastGoodBarsRef.current?.key === key ? lastGoodBarsRef.current.bars : next;
  }, [payload, asset, timeframe.key]);
  // Never draw EURUSDT ticks into interbank EUR/USD candles: that creates
  // artificial jumps/wicks. Forex candles update with their own 15s payload.
  const streamMatchesHistory = liveStreamMatchesHistory(asset, payload?.provider);
  const livePrice = useLivePriceStream(goldClosed || !streamMatchesHistory ? undefined : asset, rawBars.at(-1)?.close ?? null, undefined, { intervalMs: 1000, exchangeStream: asset !== "XAUUSD", smooth: asset !== "XAUUSD" });
  const stepSeconds = payload?.stepSeconds ?? 1800;
  // Advance the forming candle on a time boundary even if the quote is unchanged.
  // This clock adds no network requests and does not touch closed history.
  const [liveBucket, setLiveBucket] = useState(0);
  useEffect(() => {
    if (goldClosed || !streamMatchesHistory) return;
    const advance = () => {
      if (document.visibilityState === "hidden") return;
      const now = Date.now();
      setLiveBucket(hasWeekendClose(asset)
        ? Math.floor(sessionBucketMs(now, stepSeconds * 1000) / 1000)
        : Math.floor(now / (stepSeconds * 1000)) * stepSeconds);
    };
    advance();
    const timer = window.setInterval(advance, 1000);
    document.addEventListener("visibilitychange", advance);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", advance); };
  }, [asset, stepSeconds, goldClosed, streamMatchesHistory]);
  const liveBarsRef = useRef<{ key: string; bars: OhlcvBar[] } | null>(null);
  const bars = useMemo(() => {
    if (goldClosed || !streamMatchesHistory) return rawBars;
    const key = `${asset}:${timeframe.key}:${payload?.provider ?? ""}`;
    const previous = liveBarsRef.current?.key === key ? liveBarsRef.current.bars : [];
    const base = reconcileLiveBars(rawBars, previous, liveBucket);
    const next = buildLiveBars(base, livePrice, liveBucket);
    liveBarsRef.current = { key, bars: next };
    return next;
  }, [rawBars, livePrice, stepSeconds, goldClosed, asset, streamMatchesHistory, timeframe.key, payload?.serverTime, liveBucket]);
  const activeBar = bars.at(-1);
  const currentPrice = activeBar?.close ?? null;
  const demo = useDemoTrading(currentPrice, activeBar ? {
    low: activeBar.low,
    high: activeBar.high,
    startedAt: activeBar.time * 1000,
  } : null);
  const demoPositions = demo.account.positions;
  const demoActions = demo.actions;
  const [quickQty, setQuickQty] = useState(1);

  // Use the SERVER clock to decide which candles are closed. A device clock that
  // is a few minutes off would otherwise include/exclude a candle and shift the
  // HH/HL/LH/LL, BOS/CHoCH and liquidity labels between accounts.
  const serverTime = payload?.serverTime;
  const shownBars=replayIndex===null?bars:bars.slice(0,replayIndex+1);
  const observedRisk=useRef<{series:string;trade:NonNullable<NonNullable<ReturnType<typeof computeSmcOverlay>>["swingBreak"]>}|null>(null);
  const smc = useMemo(() => {
    if (shownBars.length < 10) return null;
    const now = replayIndex===null?(serverTime??Date.now()):((shownBars.at(-1)!.time+stepSeconds)*1000);
    // Closed candles come ONLY from the shared server feed. Live ticks differ per
    // browser/network (and per device clock), so letting them shape closed candles
    // made buyer/seller % differ between accounts and sessions.
    const closed = rawBars.filter((b) => (b.time + stepSeconds) * 1000 <= now);
    const last = shownBars[shownBars.length - 1]!;
    const lastClosedT = closed.at(-1)?.time ?? -Infinity;
    const forming = last.time > lastClosedT ? last : null;
    const result=computeSmcOverlay(closed, last.close, forming, { useVolume: asset === "BTCUSD", seriesKey: replayIndex===null?`${asset}:${stepSeconds}`:undefined, strict30m: STRICT_SWING_CONFIRMATION_SECONDS.has(stepSeconds) });
    const series=`${asset}:${stepSeconds}`, candidate=result.swingBreak, previous=observedRisk.current;
    if(replayIndex===null && stepSeconds===1800 && candidate){
      if(previous?.series===series && previous.trade.entryT===candidate.entryT){
        if(previous.trade.exitT!==undefined) result.swingBreak={...previous.trade};
        else if(previous.trade.breakevenT!==undefined){
          const retained={...candidate,initialSl:previous.trade.initialSl??candidate.initialSl??candidate.sl,sl:candidate.entry,breakevenT:previous.trade.breakevenT};
          if(forming && retained.exitT===undefined)advanceBreakeven(retained,{t:forming.time*1000,o:forming.open,h:forming.high,l:forming.low,c:forming.close},true);
          result.swingBreak=retained;
        }
      }
      observedRisk.current={series,trade:{...result.swingBreak!}};
    }
    return result;
  }, [bars, rawBars, stepSeconds, serverTime, asset,replayIndex]);

  // Fresh-swing exit of the High / Low strategy: notice above the chart plus a
  // sound when it appears while the chart is open (never for one present on load).
  const latestExit = useRef<{ series: string; trade: NonNullable<NonNullable<typeof smc>["swingBreak"]> } | null>(null);
  const candidateExit = wantsSwingBreak && strategiesUnlocked ? smc?.swingBreak ?? null : null;
  const exitSeries = `${asset}:${stepSeconds}`;
  // Keep the first observed exit price/key until the next entry so refreshes
  // cannot repeat the sound or restore exited risk levels.
  const previousExit = latestExit.current;
  const exitTrade = candidateExit && previousExit?.series === exitSeries
    && previousExit.trade.entryT === candidateExit.entryT && previousExit.trade.exitReason === "Fresh swing"
    ? previousExit.trade : candidateExit;
  useEffect(() => {
    latestExit.current = exitTrade ? { series: exitSeries, trade: exitTrade } : null;
  }, [exitSeries, exitTrade]);
  const exitKey = exitAlertKey(exitTrade, serverTime ?? Date.now(), stepSeconds * 1000);
  const exitSeen = useRef<{ series: string; key: string | null } | null>(null);
  const [exitDismissed, setExitDismissed] = useState<string | null>(null);
  useEffect(() => {
    if (!smc) return;
    const series = `${asset}:${stepSeconds}`;
    const seen = exitSeen.current;
    if (shouldSoundExit(seen?.series === series ? seen.key : undefined, exitKey)) playExitAlert();
    exitSeen.current = { series, key: exitKey };
  }, [smc, exitKey, asset, stepSeconds]);

  // Next-candle projection removed from the chart.
  const projection = useMemo(
    () => (false as boolean && smc ? projectNextCandles(bars, stepSeconds, smc.trend, smc.buySide, smc.sellSide, 4) : null),
    [bars, stepSeconds, smc],
  );

  const scriptRuns = useMemo(
    () =>
      scripts.map((s) => {
        if (!s.enabled || !bars.length) return { script: s, result: undefined, error: undefined };
        try {
          return { script: s, result: runJenvuScript(s.source, bars), error: undefined };
        } catch (err) {
          return { script: s, result: undefined, error: err instanceof Error ? err.message : String(err) };
        }
      }),
    [scripts, bars],
  );
  const chartScripts = useMemo(
    () =>
      scriptRuns
        .filter((r): r is typeof r & { result: ScriptResult } => Boolean(r.result))
        .map((r) => ({ id: r.script.id, result: r.result })),
    [scriptRuns],
  );

  const onToolDone = useCallback(() => setTool("cursor"), []);
  const onHoverBar = useCallback((i: number | null) => setHoverIndex(i == null ? null : Math.round(i)), []);

  const stateRef = useRef({ bars, stepSeconds, indicators, smc, smcToggles: chartSmcToggles, drawings, drawingsVisible, selectedId, scriptRuns, timeframe, payload });
  stateRef.current = { bars, stepSeconds, indicators, smc, smcToggles: chartSmcToggles, drawings, drawingsVisible, selectedId, scriptRuns, timeframe, payload };

  useImperativeHandle(ref, () => ({
    setIndicator: (id: string, on: boolean) => {
      if (!isIndicatorId(id)) return false;
      setIndicators((cur) => (on ? [...cur.filter((x) => x !== id), id] : cur.filter((x) => x !== id)));
      return true;
    },
    snapshot: () =>
      chartRef.current?.snapshot(
        `Jenvu chart · ${pairLabel} · ${stateRef.current.timeframe.label} · ${new Date().toISOString().slice(0, 16).replace("T", " ")}Z`,
      ) ?? null,
    describe: () => {
      const s = stateRef.current;
      return buildChartContext({
        timeframeLabel: s.timeframe.label,
        pairLabel: assetInfo(asset).label,
        bars: s.bars,
        stepSeconds: s.stepSeconds,
        source:
          s.payload?.source === "binance"
            ? "Binance BTC/USDT live candles"
            : s.payload?.source === "spot"
            ? `spot ${pairLabel}`
            : `PAXG candles (${s.payload?.provider ?? "exchange"}) scaled to live XAU/USD spot`,
        indicators: s.indicators,
        smc: s.smc,
        smcToggles: s.smcToggles,
        // Use the selected chart state, just like the visible overlay. The Gold
        // payload historically omitted its asset echo, which made the chart
        // show pressure while telling the AI that pressure was unavailable.
        includePressure: smcToggles.pressure && PRESSURE_TIMEFRAMES.has(s.timeframe.key) && (asset === "XAUUSD" || asset === "BTCUSD"),
        drawings: s.drawings,
        drawingsVisible: s.drawingsVisible,
        selectedId: s.selectedId,
        scripts: s.scriptRuns
          .filter((r) => r.script.enabled)
          .map((r) => ({ name: r.script.name, result: r.result, error: r.error })),
        visible: chartRef.current?.visibleWindow() ?? null,
        now: s.payload?.serverTime,
      });
    },
    hasDrawings: () => stateRef.current.drawingsVisible && stateRef.current.drawings.length > 0,
  }));

  const hovered = hoverIndex != null && hoverIndex >= 0 && hoverIndex < bars.length ? bars[hoverIndex] : bars.at(-1);
  const change = hovered ? candleChange(hovered.open, hovered.close) : null;
  const priceDigits = asset === "EURUSD" ? 5 : asset === "XAUUSD" ? 3 : 2;
  const formatPrice = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: priceDigits, maximumFractionDigits: priceDigits });
  const hoveredIdx = hovered ? bars.indexOf(hovered) : -1;

  const legendIndicators = useMemo(
    () =>
      indicators
        .filter((id) => id !== "volume" && id !== "rvol")
        .map((id) => {
          const spec = buildIndicatorSeries(id);
          return { spec, values: spec.compute(bars) };
        }),
    [indicators, bars],
  );

  const rvolSeries = useMemo(
    () => (indicators.includes("rvol") ? relativeVolume(bars.map((b) => b.volume)) : null),
    [indicators, bars],
  );
  const rvolLegend =
    rvolSeries && hovered && hoveredIdx >= 0
      ? {
          volume: hovered.volume,
          ratio: rvolSeries[hoveredIdx],
          level: rvolLevel(rvolSeries[hoveredIdx]),
          forming: hoveredIdx === bars.length - 1,
          split: volumeSplit(hovered),
        }
      : null;

  function downloadSnapshot() {
    const url = chartRef.current?.snapshot(
      `Jenvu chart · ${pairLabel} · ${timeframe.label} · ${new Date().toISOString().slice(0, 16).replace("T", " ")}Z`,
    );
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `jenvu-xauusd-${timeframe.key}-${Date.now()}.jpg`;
    a.click();
  }

  const selected = drawings.find((d) => d.id === selectedId) ?? null;

  function renderTools(vertical: boolean) {
    return (
      <>
          {TOOLS.map((t) => (
            <ToolButton key={t.id} label={t.label} active={tool === t.id} onClick={() => setTool(t.id)}>
              <t.icon className="h-[22px] w-[22px]" />
            </ToolButton>
          ))}
          <ToolButton label={TOOL_LABELS.long} active={tool === "long"} onClick={() => setTool("long")}>
            <PositionToolIcon side="long" />
          </ToolButton>
          <ToolButton label={TOOL_LABELS.short} active={tool === "short"} onClick={() => setTool("short")}>
            <PositionToolIcon side="short" />
          </ToolButton>
          <span className={vertical ? "my-1 h-px w-6 bg-border" : "mx-1 h-5 w-px shrink-0 bg-border"} aria-hidden="true" />
          <Popover>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Drawing color"
                    className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-accent"
                  >
                    <span className="h-4 w-4 rounded-full ring-2 ring-background" style={{ background: selected?.color ?? color }} />
                  </button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent side={vertical ? "right" : "bottom"}>Drawing color</TooltipContent>
            </Tooltip>
            <PopoverContent side={vertical ? "right" : "bottom"} className={cn("flex w-auto gap-1.5 p-2", theme === "dark" && "dark terminal-dark")}>
              {DRAWING_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-label={`Use color ${c}`}
                  onClick={() => {
                    setColor(c);
                    if (selectedIds.length)
                      setDrawings((cur) => cur.map((d) => (selectedIds.includes(d.id) ? { ...d, color: c } : d)));
                  }}
                  className={cn(
                    "h-6 w-6 rounded-full ring-offset-2 ring-offset-background",
                    (selected?.color ?? color) === c && "ring-2 ring-ring",
                  )}
                  style={{ background: c }}
                />
              ))}
            </PopoverContent>
          </Popover>
          <ToolButton label={magnet ? "Magnet on (snaps to OHLC)" : "Magnet off"} active={magnet} onClick={() => setMagnet((m) => !m)}>
            <TvMagnet className="h-[22px] w-[22px]" />
          </ToolButton>
          <ToolButton
            label={drawingsVisible ? "Hide drawings" : "Show drawings"}
            active={!drawingsVisible}
            onClick={() => setDrawingsVisible((v) => !v)}
          >
            {drawingsVisible ? <TvEye className="h-[22px] w-[22px]" /> : <TvEyeOff className="h-[22px] w-[22px]" />}
          </ToolButton>
          <ToolButton
            label={selectedIds.length ? "Delete selected drawings (Del)" : "Remove all drawings"}
            disabled={!drawings.length}
            onClick={() => {
              setDeleteIds(selectedIds.length ? selectedIds : drawings.map((d) => d.id));
            }}
          >
            <TvTrash className="h-[22px] w-[22px]" />
          </ToolButton>
      </>
    );
  }

  const popClass = cn("font-sans subpixel-antialiased", theme === "dark" && "dark terminal-dark border-border bg-popover text-popover-foreground");
  // Google-style pill buttons; the toolbar sits in the dashboard top bar where the price strip was.
  const railBtn = "relative inline-flex h-[26px] shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-medium text-gc-ink-muted transition-colors hover:bg-gc-console-search hover:text-gc-ink data-[state=open]:bg-gc-blue-soft data-[state=open]:text-gc-blue dark:text-muted-foreground dark:hover:bg-accent dark:data-[state=open]:bg-accent dark:data-[state=open]:text-foreground";


  const renderTimeframeMenu = (mobile = false) => (
      <Popover open={mobile ? mobileTfMenuOpen : tfMenuOpen} onOpenChange={mobile ? setMobileTfMenuOpen : setTfMenuOpen}>
        <PopoverTrigger asChild>
          <button type="button" aria-label="Chart timeframe" title="Chart timeframe" className={cn(railBtn, "px-2 font-semibold text-foreground")}>
            {timeframe.label}
            <ChevronDown className="h-3 w-3 opacity-70" />
          </button>
        </PopoverTrigger>
        <PopoverContent side="bottom" align="start" className={cn("terminal-timeframe-menu w-44 max-h-[70vh] overflow-y-auto p-1", popClass)}>
          {timeframes.map((item, index) => (
            <div key={item.key}>
            {(index === 0 || item.key.slice(-1) !== timeframes[index - 1]?.key.slice(-1)) && (
              <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                {item.key.endsWith("m") ? "Minutes" : item.key.endsWith("h") ? "Hours" : "Days"}
              </p>
            )}
            <button
              type="button"
              key={item.key}
              onClick={() => { onTimeframeChange(item); (mobile ? setMobileTfMenuOpen : setTfMenuOpen)(false); }}
              aria-pressed={item.key === timeframe.key}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] text-foreground hover:bg-accent",
                item.key === timeframe.key && "bg-accent font-semibold",
              )}
            >
              {item.label}
            </button>
            </div>
          ))}
        </PopoverContent>
      </Popover>
  );

  const rail = (
    <nav aria-label="Chart tools" className="flex min-w-0 flex-1 items-center gap-0.5">
      <button type="button" aria-label="Open menu" onClick={() => window.dispatchEvent(new Event("jenvu:open-mobile-nav"))} className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted md:inline-flex lg:hidden"><Menu className="h-4 w-4" /></button>
      <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto md:-ml-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <Popover><PopoverTrigger asChild><button type="button" className={railBtn} aria-label="Search symbol"><Search size={16}/><span>{asset}</span></button></PopoverTrigger><PopoverContent className={cn("terminal-symbol-search",popClass)}><input aria-label="Search chart symbols" placeholder="Search symbols" value={symbolSearch} onChange={e=>setSymbolSearch(e.target.value)}/>{CHART_ASSETS.filter(a=>`${a.symbol} ${a.label}`.toLowerCase().includes(symbolSearch.toLowerCase())).map(a=><button type="button" key={a.symbol} onClick={()=>onAssetChange?.(a.symbol)}><AssetLogo asset={a.symbol} size={18}/>{a.symbol} · {a.label}</button>)}</PopoverContent></Popover>
      <div role="group" aria-label="Pair" className="terminal-pair-group mr-1 flex shrink-0 items-center gap-0.5 rounded-lg p-0.5">
        {CHART_ASSETS.map(({ symbol: a, label }) => (
          <button
            key={a}
            type="button"
            aria-pressed={asset === a}
            aria-label={label}
            title={label}
            onClick={() => onAssetChange?.(a)}
            className={cn(
              "inline-flex h-[22px] items-center gap-1 rounded-md px-1.5 font-mono text-[10px] font-semibold text-muted-foreground hover:text-foreground",
              asset === a && "ask-jenvu-pair text-black",
            )}
          >
            <AssetLogo asset={a} size={14} />
            <span className="hidden lg:inline">{label}</span>
          </button>
        ))}
      </div>
      <span className="mx-1 h-5 w-px shrink-0 bg-gc-line" aria-hidden="true" />
      {renderTimeframeMenu()}
      <span className="mx-1 h-5 w-px shrink-0 bg-gc-line" aria-hidden="true" />
      <Popover><PopoverTrigger asChild><button type="button" className={railBtn} aria-label="Chart type">{chartStyle==="candles"?<CandlestickChart size={16}/>:<LineChart size={16}/>}</button></PopoverTrigger><PopoverContent className={cn("terminal-symbol-search",popClass)}><button type="button" aria-pressed={chartStyle==="candles"} onClick={()=>setChartStyle("candles")}>Candles</button><button type="button" aria-pressed={chartStyle==="area"} onClick={()=>setChartStyle("area")}>Line</button></PopoverContent></Popover>
      <button type="button" className={railBtn} aria-label="Replay chart" aria-pressed={replayIndex!==null} disabled={bars.length<20} onClick={()=>setReplayIndex(i=>i===null?Math.max(10,bars.length-50):null)}><Play size={15}/>Replay</button>
      <Button variant="ghost" type="button" onClick={() => setIndicatorLibraryOpen(true)} aria-label="Indicators" title="Indicators" className={railBtn}>
        <Activity className="h-4 w-4" />
        <span className="hidden xl:inline">Indicators</span>
        {indicators.length > 0 && <span className="px-0.5 font-mono text-[11px] text-current">{indicators.length}</span>}
      </Button>
      <span className="mx-1 h-5 w-px shrink-0 bg-gc-line" aria-hidden="true" />
      <button type="button" onClick={downloadSnapshot} aria-label="Download chart snapshot" title="Download chart snapshot" className={railBtn}>
        <Camera className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => chartRef.current?.fit()} aria-label="Reset chart view" title="Reset view" className={railBtn}>
        <RotateCcw className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? "Exit fullscreen chart" : "Fullscreen chart"} title={fullscreen ? "Exit fullscreen" : "Fullscreen chart"} className={railBtn}>
        {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
      </button>
      </div>
      {railSlot && <div className="ml-auto flex shrink-0 items-center gap-0.5 pl-2">{railSlot}</div>}
    </nav>
  );

  return (
    <div ref={workspaceRef} data-testid="chart-workspace" className={cn("vela-workspace relative flex h-full min-h-0 w-full bg-background", fullscreen ? "terminal-zen" : toolbarHost ? "" : "md:pt-[38px]")}>
      {!fullscreen && <div className="vela-chart-tabs" role="tablist" aria-label="Chart tabs">{chartTabs.map(a=><button key={a} role="tab" aria-selected={asset===a} onClick={()=>onAssetChange?.(a)}><AssetLogo asset={a} size={15}/>{a} · {timeframe.label}</button>)}<Popover><PopoverTrigger asChild><button type="button" aria-label="Add chart tab"><Plus size={16}/></button></PopoverTrigger><PopoverContent className={cn("terminal-symbol-search",popClass)}>{CHART_ASSETS.map(a=><button type="button" key={a.symbol} onClick={()=>{setChartTabs(t=>t.includes(a.symbol)?t:[...t,a.symbol]);onAssetChange?.(a.symbol);}}>{a.symbol}</button>)}</PopoverContent></Popover></div>}
      {replayIndex!==null && <div className="vela-replay-controls"><span>Historical replay · {new Date((shownBars.at(-1)?.time??0)*1000).toISOString().slice(0,16).replace("T"," ")} UTC</span><input type="range" aria-label="Replay candle" min={10} max={Math.max(10,bars.length-1)} value={replayIndex} onChange={e=>setReplayIndex(Number(e.target.value))}/><button type="button" aria-label="Next replay candle" onClick={()=>setReplayIndex(i=>Math.min(bars.length-1,(i??0)+1))}>Next candle</button><button type="button" onClick={()=>setReplayIndex(null)}>Go live</button></div>}
      {stepSeconds===1800 && strategiesUnlocked && smc?.swingBreak?.breakevenT!==undefined && smc.swingBreak.exitT===undefined && <div role="status" className="vela-breakeven-notice">+1R reached · SL → Entry {smc.swingBreak.entry.toFixed(2)}. Update your broker stop manually.</div>}
      {fullscreen && (
        <FullscreenNotice onExit={() => setFullscreen(false)} />
      )}
      {exitKey && exitTrade && exitDismissed !== exitKey && (
        <div role="status" data-testid="swing-exit-notice" className="absolute left-1/2 top-12 z-30 flex max-w-[calc(100%-6rem)] -translate-x-1/2 items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-[12px] font-medium text-foreground shadow-sm">
          <span className="min-w-0 truncate">Exit {exitTrade.side} now at {exitTrade.exit?.toFixed((exitTrade.exit ?? 0) < 10 ? 5 : 2)}: {exitTrade.exitTurn ? "1-candle turn" : `fresh ${exitTrade.side === "BUY" ? "High" : "Low"} shown`}</span>
          <button type="button" aria-label="Dismiss exit notice" className="shrink-0 text-muted-foreground hover:text-foreground" onClick={() => setExitDismissed(exitKey)}><X className="size-3.5" aria-hidden="true" /></button>
        </div>
      )}
      <AlertDialog open={deleteIds !== null} onOpenChange={(open) => { if (!open) setDeleteIds(null); }}>
        <AlertDialogContent overlayClassName="terminal-drawing-backdrop" className={cn("terminal-drawing-dialog", theme === "dark" && "dark terminal-dark")}>
          <button type="button" aria-label="Close delete dialog" className="terminal-dialog-close" onClick={() => setDeleteIds(null)}><X aria-hidden="true" /></button>
          <AlertDialogHeader>
            <AlertDialogTitle>{deleteIds?.length === 1 ? "Delete drawing?" : "Delete drawings?"}</AlertDialogTitle>
            <AlertDialogDescription>Doing this will permanently delete {deleteIds?.length === 1 ? "your selected drawing" : "your selected drawings"}. Candles and indicators will stay.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="terminal-delete-action" onClick={() => { setDrawings((cur) => cur.filter((d) => !deleteIds?.includes(d.id))); setSelectedIds([]); setDeleteIds(null); }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={noteRequest !== null} onOpenChange={(open) => { if (!open) { noteRequest?.complete(""); setNoteRequest(null); } }}>
        <AlertDialogContent overlayClassName="terminal-drawing-backdrop" className={cn("terminal-drawing-dialog", theme === "dark" && "dark terminal-dark")}>
          <button type="button" aria-label="Close text dialog" className="terminal-dialog-close" onClick={() => { noteRequest?.complete(""); setNoteRequest(null); }}><X aria-hidden="true" /></button>
          <AlertDialogHeader><AlertDialogTitle>Drawing note</AlertDialogTitle><AlertDialogDescription>Enter the text to place on your chart.</AlertDialogDescription></AlertDialogHeader>
          <input aria-label="Drawing note text" maxLength={80} value={noteText} onChange={(e) => setNoteText(e.target.value)} className="rounded border border-border bg-transparent p-2" />
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => { noteRequest?.complete(noteText); setNoteRequest(null); }}>Add note</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <IndicatorLibrary
        open={indicatorLibraryOpen} onOpenChange={setIndicatorLibraryOpen} theme={theme}
        indicators={indicators}
        locked={!strategiesUnlocked}
        onToggle={(id) => setIndicators((cur) => cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id])}
        overlays={SMC_LABELS.map((item) => ({
          ...item,
          available: (item.key !== "swingBreak" || (SWING_BREAK_TIMEFRAMES.has(timeframe.key) && (asset === "XAUUSD" || asset === "EURUSD"))) && (item.key !== "sdStrategy" || SD_ZONE_TIMEFRAMES.has(timeframe.key)) && (item.key !== "sdHistory" || SD_HISTORY_TIMEFRAMES.has(timeframe.key)) && ((item.key !== "swingSweep" && item.key !== "sweeps" && item.key !== "priceAction") || SWING_SWEEP_TIMEFRAMES.has(timeframe.key) || (timeframe.key === "30m" && item.key !== "sweeps")),
          locked: !strategiesUnlocked,
          active: Boolean(chartSmcToggles[item.key]),
        }))}
        onOverlayToggle={(key) => setSmcToggles((cur) => ({ ...cur, [key]: !(cur[key] ?? DEFAULT_SMC[key]), ...(key === "swingBreak" ? { structure: !(cur[key] ?? DEFAULT_SMC[key]) } : {}) }))}
        onDefaults={() => {
          setIndicators([...DEFAULT_TERMINAL_INDICATORS]);
          setSmcToggles({ ...DEFAULT_SMC });
          const defaultTimeframe = timeframes.find((item) => item.key === DEFAULT_TERMINAL_TIMEFRAME);
          if (defaultTimeframe) onTimeframeChange(defaultTimeframe);
        }}
      />
      {!fullscreen && (toolbarHost ? (
        createPortal(rail, toolbarHost)
      ) : (
        <div className="terminal-toolbar absolute inset-x-0 top-0 z-[5] hidden h-[38px] items-center border-b border-terminal-line dark:border-border bg-background px-2 md:flex">{rail}</div>
      ))}
      <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", sidePanelOpen && "terminal-page-scroll lg:gap-3 lg:overflow-y-auto lg:p-3")}>
      {sidePanelOpen && (
        <div className="hidden lg:block">
          <TerminalSymbolHeader asset={asset} price={currentPrice} tab={marketTab} onTabChange={setMarketTab} marketOpen={!goldClosed} />
        </div>
      )}
      {sidePanelOpen && <TerminalTabBody tab={marketTab} bars={bars} timeframeKey={timeframe.key} />}
      <div className={cn("flex min-h-0 min-w-0 flex-1", sidePanelOpen && "lg:h-[calc(100dvh-150px)] lg:min-h-[540px] lg:flex-none lg:gap-3", sidePanelOpen && marketTab !== "overview" && "lg:hidden")}>
      <div
        className={cn(
          "flex min-h-0 min-w-0 flex-1 flex-col bg-background",
          // TradingView-style: one flush canvas in both looks, panels split by thin lines.
          sidePanelOpen ? "lg:h-full lg:overflow-hidden lg:rounded-none lg:bg-card" : "overflow-hidden",
        )}
      >
      {/* Top bar — phones only: on laptops and tablets every control lives in the side bar. */}
      <div className={cn("flex h-11 shrink-0 items-center gap-1 overflow-x-auto border-b border-border pl-0 pr-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:hidden", fullscreen && "!hidden")}>

        <div className="sticky left-0 z-10 mr-1 flex h-full shrink-0 items-center gap-0.5 border-r border-border bg-background pl-0.5 pr-1">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => window.dispatchEvent(new Event("jenvu:open-mobile-nav"))}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-foreground hover:bg-muted md:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={mobileToolsOpen ? "Hide drawing tools" : "Show drawing tools"}
            title={mobileToolsOpen ? "Hide drawing tools" : "Show drawing tools"}
            onClick={() => setMobileToolsOpen((v) => !v)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-foreground hover:bg-muted md:hidden"
          >
            {mobileToolsOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </button>
          <span className="hidden md:inline-flex"><AssetLogo asset={asset} size={22} /></span>
        </div>

        <div role="group" aria-label="Pair" className="terminal-pair-group mr-1 flex shrink-0 items-center gap-0.5 rounded-lg p-0.5 md:hidden">
          {CHART_ASSETS.map(({ symbol: a, label }) => (
            <button
              key={a}
              type="button"
              aria-pressed={asset === a}
              aria-label={label}
              title={label}
              onClick={() => onAssetChange?.(a)}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-md px-1.5 font-mono text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground",
                asset === a && "ask-jenvu-pair text-black",
              )}
            >
              <AssetLogo asset={a} size={14} />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
        <span className="mx-1 h-5 w-px shrink-0 bg-border md:hidden" aria-hidden="true" />

        <div className="shrink-0 md:hidden">{renderTimeframeMenu(true)}</div>
        <span className="mx-1 h-5 w-px shrink-0 bg-border md:hidden" aria-hidden="true" />

        <Button variant="ghost" type="button" onClick={() => setIndicatorLibraryOpen(true)} aria-label="Indicators" title="Indicators" className="flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground md:hidden">
          <Activity className="h-3.5 w-3.5" />
          <span>{indicators.length}</span>
        </Button>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={downloadSnapshot}
              aria-label="Download chart snapshot"
              className="flex md:hidden h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Download chart snapshot</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => chartRef.current?.fit()}
              aria-label="Reset chart view"
              className="flex md:hidden h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Reset view</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={fullscreen ? "Exit fullscreen chart" : "Fullscreen chart"}
              className="flex md:hidden h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </TooltipTrigger>
          <TooltipContent>{fullscreen ? "Exit fullscreen" : "Fullscreen chart"}</TooltipContent>
        </Tooltip>

        {demoTradingEnabled && (
          <div className="hidden md:contents">
            <DemoTradingPanel open={paperOpen} onToggle={() => setPaperOpen((v) => !v)} count={demoPositions.length} pnl={currentPrice ? demoPositions.reduce((s, p) => s + positionPnl(p, currentPrice), 0) : 0} />
          </div>
        )}

        {mobileNewsRow && (
          <>
            <span className="mx-1 h-5 w-px shrink-0 bg-border md:hidden" aria-hidden="true" />
            <div className="flex shrink-0 items-center md:hidden">{mobileNewsRow}</div>
          </>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-2">{rightSlot}</div>
      </div>


      <div className="flex min-h-0 flex-1">
        {/* Drawing toolbar */}
        <nav
          aria-label="Drawing tools"
          className={cn(
            "w-[48px] shrink-0 flex-col items-center gap-0.5 overflow-y-auto border-r border-border pb-1 pt-1 [scrollbar-width:none] md:!flex [&::-webkit-scrollbar]:hidden",
            mobileToolsOpen ? "flex" : "hidden",
            fullscreen && "!hidden md:!hidden",
          )}
        >
          <button
            type="button"
            onClick={() => setMobileToolsOpen(false)}
            aria-label="Close drawing tools"
            title="Close drawing tools"
            className="mb-1 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
          {renderTools(true)}
        </nav>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1">
            <MemoChart
              key={`${asset}:${timeframe.key}`}
              ref={chartRef}
              bars={shownBars}
              stepSeconds={stepSeconds}
              sundayGridBreak={hasWeekendClose(asset)}
              indicators={strategiesUnlocked ? indicators : []}
              scripts={chartScripts}
              smc={smc ? { ...smc, swingBreak: wantsSwingBreak && strategiesUnlocked ? exitTrade : null, estimatedTp1: null } : smc}
              smcToggles={chartSmcToggles}
              showSmcPressure={showSmcPressure}
              projection={projection}
              demoPositions={demoTradingEnabled ? demoPositions : []}
              demoPrice={demoTradingEnabled && demoPositions.length ? currentPrice : null}
              demoActions={demoActions}
              drawings={drawings}
              drawingsVisible={drawingsVisible}
              tool={tool}
              color={color}
              magnet={magnet}
              selectedId={selectedId}
              selectedIds={selectedIds}
              onSelectMany={setSelectedIds}
              onDeleteRequest={setDeleteIds}
              onTextRequest={(complete) => { setNoteText(""); setNoteRequest({ complete }); }}
              onSelect={setSelectedId}
              onDrawingsChange={setDrawings}
              onToolDone={onToolDone}
              onHoverBar={onHoverBar}
              resetKey={`${asset}:${timeframe.key}:${payload ? "ready" : "loading"}`}
              theme={theme}
              chartStyle={chartStyle}
            />

            {wantsSwingBreak && strategiesUnlocked && (
              <div data-testid="confirmation-entry-hint" className="pointer-events-none absolute bottom-8 left-2 z-[3] max-w-[calc(100%-100px)] bg-background/90 px-1.5 py-0.5 text-[10px] leading-4 text-muted-foreground">
                {CONFIRMATION_ENTRY_HINT}
              </div>
            )}
            {/* Legend */}
            <div
              className={cn(
                "pointer-events-none absolute left-2 top-1.5 z-[3] max-w-[calc(100%-85px)] space-y-0.5 font-sans text-[11px] font-normal leading-4",
                "text-foreground",
              )}
            >
              <div data-testid="chart-status-line" style={{ scrollbarWidth: "none" }} className="pointer-events-auto mb-1 hidden max-w-full flex-nowrap overflow-x-auto items-center gap-x-1.5 whitespace-nowrap text-[13px] leading-5 md:flex">
                <AssetLogo asset={asset} size={16} className="shrink-0" />
                <span className="font-normal">{asset === "XAUUSD" ? "Gold Spot / U.S. Dollar" : assetInfo(asset).title}</span>
                <span className="text-muted-foreground">· {timeframe.label} · {payload?.provider ?? "Loading feed"}</span>
                <span className={cn("inline-flex items-center gap-1 rounded-full px-1.5 text-[11px]", goldClosed ? "terminal-market-closed" : "terminal-market-open")}>
                  <span className={cn("h-1.5 w-1.5 rounded-full", goldClosed ? "bg-current" : "bg-[#089981]")} />
                  {goldClosed ? "Closed" : "Open"}
                </span>
                <span className="terminal-data-badges inline-flex shrink-0 items-center border-0 text-[11px]" title="Indicative proxy feed; not OANDA market data">
                  <span className="terminal-indicative inline-flex items-center gap-1 px-1.5"><span aria-hidden>≈</span>Indicative data</span>
                  <span className="terminal-realtime rounded-full px-1.5">Real-time</span>
                </span>
                {hovered && (
                  <>
                    <span>
                      O<span className={hovered.close >= hovered.open ? "text-[#089981]" : "text-[#f23645]"}>{formatPrice(hovered.open)}</span>
                    </span>
                    <span>
                      H<span className={hovered.close >= hovered.open ? "text-[#089981]" : "text-[#f23645]"}>{formatPrice(hovered.high)}</span>
                    </span>
                    <span>
                      L<span className={hovered.close >= hovered.open ? "text-[#089981]" : "text-[#f23645]"}>{formatPrice(hovered.low)}</span>
                    </span>
                    <span>
                      C<span className={hovered.close >= hovered.open ? "text-[#089981]" : "text-[#f23645]"}>{formatPrice(hovered.close)}</span>
                    </span>
                    {change != null && (
                      <span className={change.amount >= 0 ? "text-[#089981]" : "text-[#f23645]"}>
                        {change.amount >= 0 ? "+" : ""}{formatPrice(change.amount)} ({change.percent >= 0 ? "+" : ""}{change.percent.toFixed(2)}%)
                      </span>
                    )}
                  </>
                )}
              </div>
              {demoTradingEnabled && chartQuickButtons && (
                <div className="mb-1.5">
                  <QuickTradeButtons price={currentPrice} onPick={setTicketSide} />
                </div>
              )}
              {rvolLegend && (
                <div className="flex flex-wrap items-center gap-x-2 text-muted-foreground">
                  <span>Vol</span>
                  <b className="text-foreground">{formatVolume(rvolLegend.volume)}</b>
                  {rvolLegend.level && (
                    <span
                      className={cn(
                        "rounded px-1",
                        rvolLegend.level === "ultra" && "bg-destructive/15 font-semibold text-destructive",
                        rvolLegend.level === "high" && "bg-primary/10 font-semibold text-primary",
                      )}
                    >
                      {rvolLegend.ratio.toFixed(1)}× {RVOL_LABEL[rvolLegend.level]}
                      {rvolLegend.level === "ultra" ? " 🔥" : rvolLegend.level === "high" ? " ⚠" : ""}
                    </span>
                  )}
                  <span className="text-[#089981]">Buy {Math.round(rvolLegend.split.buyShare * 100)}%</span>
                  <span className="text-[#f23645]">Sell {Math.round((1 - rvolLegend.split.buyShare) * 100)}%</span>
                  <b
                    className={cn(
                      rvolLegend.split.side === "buy" && "text-[#089981]",
                      rvolLegend.split.side === "sell" && "text-[#f23645]",
                    )}
                  >
                    {rvolLegend.split.side === "buy" ? "Buyers" : rvolLegend.split.side === "sell" ? "Sellers" : "Balanced"}
                    {(rvolLegend.level === "high" || rvolLegend.level === "ultra") && rvolLegend.split.side !== "balanced"
                      ? rvolLegend.split.side === "buy" ? " · Buy spike" : " · Sell spike"
                      : ""}
                  </b>
                  {rvolLegend.forming && <span className="opacity-70">(forming)</span>}
                </div>
              )}
              {legendIndicators.map(({ spec, values }) => (
                <div key={spec.id} className="flex flex-nowrap gap-x-2 whitespace-nowrap text-muted-foreground">
                  <span>{spec.name}</span>
                  {spec.lines.map((l, i) => {
                    const v = hoveredIdx >= 0 ? values[i][hoveredIdx] : NaN;
                    return (
                      <span key={l.title} style={{ color: l.kind === "histogram" ? undefined : l.color }}>
                        {Number.isFinite(v) ? v.toFixed(Math.abs(v) < 10 ? 5 : 2) : "—"}
                      </span>
                    );
                  })}
                </div>
              ))}
              {chartScripts.map((s) => (
                <div key={s.id} className="flex flex-nowrap gap-x-2 whitespace-nowrap text-muted-foreground">
                  <span>{s.result.name}</span>
                  {s.result.plots.map((p) => {
                    const v = hoveredIdx >= 0 ? p.values[hoveredIdx] : NaN;
                    return (
                      <span key={p.title} style={{ color: p.color }}>
                        {Number.isFinite(v) ? v.toFixed(Math.abs(v) < 10 ? 5 : 2) : "—"}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>

            {demoTradingEnabled && ticketSide && (
              <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-transparent p-3" onClick={(e) => { if (e.target === e.currentTarget) setTicketSide(null); }}>
                <OrderTicket
                  side={ticketSide}
                  onSideChange={setTicketSide}
                  onClose={() => setTicketSide(null)}
                  price={currentPrice}
                  trading={demo}
                  onPlaced={() => { setTicketSide(null); setPaperOpen(true); }}
                />
              </div>
            )}


            {chartQuery.isPending && (
              <div className="absolute inset-0 z-[4] flex items-center justify-center bg-background/70 text-sm text-muted-foreground">
                Loading {pairLabel} {timeframe.label} candles…
              </div>
            )}
            {chartQuery.isError && !payload && (
              <div className="absolute inset-0 z-[4] flex flex-col items-center justify-center gap-2 bg-background text-sm">
                <p>The {pairLabel} price feed is not responding right now.</p>
                <button
                  type="button"
                  className="rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent"
                  onClick={() => void chartQuery.refetch()}
                >
                  Try again
                </button>
              </div>
            )}
          </div>

          {/* TradingView-style bottom bar: quick ranges + live clock (desktop). */}
          <div className={cn("hidden h-8 shrink-0 items-center gap-0.5 border-t-4 border-terminal-line dark:border-border bg-background px-2 font-sans md:flex", fullscreen && "flex overflow-x-auto")}>
            {/* Touch screens have no Escape key: this stays after the hint fades. */}
            {fullscreen && (
              <button type="button" onClick={() => setFullscreen(false)} title="Exit fullscreen" aria-label="Exit fullscreen chart" data-testid="fullscreen-exit" className="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-foreground hover:bg-accent">
                <Minimize2 className="h-4 w-4" />
              </button>
            )}
            {RANGE_BUTTONS.map((r) => (
              <button
                key={r.key}
                type="button"
                title={`${r.label} range`}
                onClick={() => {
                  const next = timeframes.find((t) => t.key === PERIOD_TIMEFRAME[r.key]);
                  if (next && next.key !== timeframe.key) onTimeframeChange(next);
                  else chartRef.current?.fit();
                }}
                className="h-6 rounded px-1.5 text-[13px] font-normal text-foreground hover:bg-accent hover:text-foreground"
              >
                {r.label}
              </button>
            ))}
            <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
            <button type="button" onClick={() => chartRef.current?.fit()} title="Go to latest" aria-label="Go to latest" className="inline-flex h-6 w-6 items-center justify-center rounded text-foreground/80 hover:bg-accent hover:text-foreground">
              <CalendarRange className="h-4 w-4" />
            </button>
            <UtcClock />
          </div>

          {!fullscreen && demoTradingEnabled && paperOpen && <PaperTradingPanel trading={demo} price={currentPrice} onClose={() => setPaperOpen(false)} />}

          {!fullscreen && scriptPanelOpen && (
            <ScriptPanel
              scripts={scripts}
              runs={scriptRuns.map((r) => ({ id: r.script.id, result: r.result, error: r.error }))}
              onChange={setScripts}
              onClose={() => setScriptPanelOpen(false)}
            />
          )}
        </div>
      </div>
    </div>
      </div>
      {sidePanelOpen && marketTab === "overview" && (
        <TerminalPeriodReturns
          asset={asset}
          timeframeKey={timeframe.key}
          onPick={(period) => {
            const next = timeframes.find((t) => t.key === PERIOD_TIMEFRAME[period]);
            if (next && next.key !== timeframe.key) onTimeframeChange(next);
            else chartRef.current?.fit();
          }}
        />
      )}
      </div>
    </div>
  );
});
