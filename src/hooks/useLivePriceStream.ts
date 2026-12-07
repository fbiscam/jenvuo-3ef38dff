import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getLiveTick } from "@/lib/gold-analysis.functions";

// XAU-only build: no Binance streams. All XAU pairs are polled via the
// server tick fetcher so the header stays in sync with the analysis feed.
// XAU/USD: Binance gold perpetual order book gives sub-second movement; we add a basis so
// the price stays aligned with real spot gold from the server feed.
function binanceStreamFor(symbol: string): string | null {
  const s = symbol.toUpperCase().replace("/", "");
  if (s === "XAUUSD") return "wss://fstream.binance.com/ws/xauusdt@bookTicker";
  if (s === "BTCUSD") return "wss://stream.binance.com:9443/ws/btcusdt@bookTicker";
  if (s === "EURUSD") return "wss://stream.binance.com:9443/ws/eurusdt@bookTicker";
  return null;
}
/** Streams already quoted on the chart's own scale need no spot basis. */
const NO_BASIS = new Set(["BTCUSD", "EURUSD"]);
const BACKUP_STREAMS: Record<string, string[]> = {
  EURUSD: ["wss://data-stream.binance.vision/ws/eurusdt@bookTicker", "wss://stream.binance.com:443/ws/eurusdt@bookTicker"],
  BTCUSD: ["wss://data-stream.binance.vision/ws/btcusdt@bookTicker", "wss://stream.binance.com:443/ws/btcusdt@bookTicker"],
};



export type LiveTickHandler = (price: number, tMs: number) => void;

/**
 * Streaming live price hook.
 *  - Crypto: Binance trade WebSocket (sub-second ticks).
 *  - Forex / Metals / Indices / Stocks: fast polling (1s) of server `getLiveTick` as fallback.
 *  - Displays a smoothed price via requestAnimationFrame interpolation so the
 *    header updates look continuous rather than jumping every poll/tick.
 *
 * `onTick` fires with the raw (un-smoothed) market price — use it for TP/SL
 * checks, sparkline updates, and chart bar updates.
 */
export function useLivePriceStream(
  symbol: string | undefined,
  seedPrice: number | null,
  onTick?: LiveTickHandler,
  opts?: { intervalMs?: number; exchangeStream?: boolean; smooth?: boolean },
) {
  const [price, setPrice] = useState<number | null>(seedPrice ?? null);
  const fetchTick = useServerFn(getLiveTick);
  const intervalMs = opts?.intervalMs ?? 1000;
  const exchangeStream = opts?.exchangeStream ?? true;
  const smooth = opts?.smooth ?? true;

  const targetRef = useRef<number | null>(seedPrice ?? null);
  const displayRef = useRef<number | null>(seedPrice ?? null);
  const onTickRef = useRef<LiveTickHandler | undefined>(onTick);
  onTickRef.current = onTick;

  useEffect(() => {
    if (!symbol) return;
    let stopped = false;
    let ws: WebSocket | null = null;
    let pollId: ReturnType<typeof setTimeout> | null = null;
    let raf: number | null = null;

    // Reset refs on symbol change so first tick from the new market renders
    // immediately rather than being lerped from the previous symbol's price.
    targetRef.current = null;
    displayRef.current = null;

    const isHidden = () =>
      typeof document !== "undefined" && document.visibilityState === "hidden";

    const pushTick = (p: number, tMs: number) => {
      if (!Number.isFinite(p)) return;
      const prev = displayRef.current;
      targetRef.current = p;
      if (!smooth || prev == null || Math.abs(p - prev) / p > 0.0025) {
        displayRef.current = p;
        setPrice(p);
      }
      onTickRef.current?.(p, tMs);
    };

    const startPolling = (ms: number) => {
      if (pollId) return;
      const tick = async () => {
        if (isHidden()) {
          if (!stopped) pollId = setTimeout(tick, ms);
          return;
        }
        try {
          const t = await fetchTick({ data: { symbol } });
          if (stopped || !t) return;
          if (stream && lastStreamPrice != null) {
            // Recalibrate basis only when spot actually prints a new value.
            if (NO_BASIS.has(symbol.toUpperCase().replace("/", ""))) {
              basis = 0;
            } else if (t.price !== lastSpot) {
              lastSpot = t.price;
              const raw = t.price - lastStreamPrice;
              // Smooth the spot adjustment so the price doesn't jump on every recalibration.
              basis = basis == null || Math.abs(raw - basis) > 5 ? raw : basis * 0.6 + raw * 0.4;
            }
            if (basis == null) basis = t.price - lastStreamPrice;
            if (!streamAlive()) pushTick(t.price, typeof t.t === "number" ? t.t : Date.now());
          } else {
            lastSpot = t.price;
            pushTick(t.price, typeof t.t === "number" ? t.t : Date.now());
          }
        } catch { /* keep last */ }
        finally {
          // While the free browser stream is delivering ticks, the server poll
          // only recalibrates the spot basis — no need to pay for it every second.
          if (!stopped) pollId = setTimeout(tick, stream && streamAlive() ? Math.max(ms, 15_000) : ms);
        }
      };
      void tick();
    };

    const stream = exchangeStream ? binanceStreamFor(symbol) : null;
    let lastStreamPrice: number | null = null;
    let lastStreamAt = 0;
    let lastSpot: number | null = null;
    let basis: number | null = NO_BASIS.has(symbol.toUpperCase().replace("/", "")) ? 0 : null;
    const streamAlive = () => Date.now() - lastStreamAt < 5000;
    let firstTickTimer: ReturnType<typeof setTimeout> | null = null;
    if (stream && typeof WebSocket !== "undefined") {
      // Rotate between primary and backup hosts and reconnect when a socket drops,
      // so the chart keeps moving on networks that block one Binance host.
      const hosts = [stream, ...(BACKUP_STREAMS[symbol.toUpperCase().replace("/", "")] ?? [])];
      let attempt = 0;
      const connect = () => {
        if (stopped) return;
        try {
          ws = new WebSocket(hosts[attempt % hosts.length]);
        } catch {
          attempt++;
          firstTickTimer = setTimeout(connect, 2000);
          return;
        }
        ws.onmessage = (ev) => {
          try {
            const d = JSON.parse(ev.data);
            const p = (parseFloat(d.b) + parseFloat(d.a)) / 2;
            if (!Number.isFinite(p) || p <= 0) return;
            if (p === lastStreamPrice) { lastStreamAt = Date.now(); return; }
            lastStreamPrice = p;
            lastStreamAt = Date.now();
            if (basis != null) pushTick(p + basis, Date.now());
          } catch { /* ignore */ }
        };
        ws.onerror = () => { /* fall through to onclose */ };
        ws.onclose = () => {
          if (stopped) return;
          attempt++;
          firstTickTimer = setTimeout(connect, Math.min(1000 * attempt, 5000));
        };
      };
      connect();
      // Polling keeps running to supply spot basis and as fallback.
      startPolling(intervalMs);
    } else {
      startPolling(intervalMs);
    }

    // Re-fetch immediately when the tab becomes visible again so the price
    // isn't stale after a long backgrounding.
    const onVis = () => {
      if (stopped || isHidden()) return;
      void (async () => {
        try {
          const t = await fetchTick({ data: { symbol } });
          if (!stopped && t) pushTick(t.price, typeof t.t === "number" ? t.t : Date.now());
        } catch { /* ignore */ }
      })();
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVis);
    }

    // RAF smoother — pauses automatically when tab is hidden (browsers throttle
    // rAF to ~0), and we early-out when nothing changed.
    const loop = () => {
      if (stopped) return;
      const target = targetRef.current;
      const cur = displayRef.current;
      if (target != null && cur != null) {
        const diff = target - cur;
        if (Math.abs(diff) > Math.abs(target) * 1e-7) {
          const next = cur + diff * 0.5;
          const settled = Math.abs(target - next) < Math.abs(target) * 1e-6;
          displayRef.current = settled ? target : next;
          setPrice(displayRef.current);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      stopped = true;
      if (firstTickTimer) clearTimeout(firstTickTimer);
      if (ws) { try { ws.close(); } catch { /* ignore */ } }
      if (pollId) clearTimeout(pollId);
      if (raf != null) cancelAnimationFrame(raf);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVis);
      }
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, intervalMs, exchangeStream, smooth]);


  return price;
}

