# Terminal UI rules

- Terminal keeps the compact desktop website rail and original pair spacing/inset; hide duplicate top-bar menu/brand at desktop rail widths but retain mobile navigation. Selected rail links use white with black icons; drawing tools share the Ask Jenvu background so their highlight remains independent from page selection.

- Terminal dashboard cards share live quotes and technicals through `src/components/terminal/terminal-market.tsx`: one cache, so the top cards and Market Watch never show different prices.
- Desktop Terminal follows the TradingView symbol-page layout: `TerminalSymbolHeader` (name, live price, tabs) on top; the Overview tab shows the main chart, range-return buttons (each switches the chart timeframe) and the market cards; other tabs hide the chart with CSS so it stays mounted. The main chart defaults to Candles and offers Line (area, coloured against the previous UTC-day close), remembering explicit picks per browser. Range-return buttons read the charted market's own history (Gold = COMEX futures, BTC-USD, EURUSD=X) and the header's "Moves …" box lists that market's movers; the Seasonals tab reads gold history (daily 10y + monthly max) and headlines (Google News RSS) through `src/lib/terminal-overview.functions.ts`, fetched one after another with an in-memory cache; maths lives in `src/lib/chart/gold-history.ts` (tested): parallel bursts get rate-limited by the price source.
- Terminal opens in the light (white) look; only an explicit pick (side-rail switch or Settings → Preferences, saved as `pickedLook`) turns it dark: the old auto-saved `look` value is ignored so every account starts white.
- Dark chart palette is pure black (`#000000` background in `CHART_THEMES.dark`): user wants the chart fully black.
- Chartable Terminal markets (Gold XAUUSD default, BTCUSD, EURUSD) with their labels, decimals, logos and weekend-close rule live once in `terminal-assets.tsx`; the server chart loaders already accept all three: one list keeps the pair switch, header and watchlist in step.
- Only apply browser live ticks when their provider matches candle history; interbank EUR/USD history uses its own refreshed candles, not EURUSDT stream prices, to prevent artificial wicks from mixing forex and stablecoin feeds.
- Gold chart opts into public Gate XAU_USDT executions only with Gate history, anchored once to the displayed scale without smoothing or moving spot basis; when the socket is blocked the browser reads Gate's public last-execution quote every 2s (`gateGoldRestTick`, tested) and only then the 15s server fallback, and other consumers keep their defaults. Why: faster real ticks without per-second Cloud calls or mixed-source jumps.
- The desktop right panel (`TerminalWatchlist.tsx`, opened by the header "Technicals & News" toggle) has its own selected market: chart changes also select that market in the panel, but panel changes never change the chart. `selectTerminalMarket` controls both selections. Shared `useDailyMarket`/`FeedVolumeDisplay` keeps the panel's daily feed-volume/30D comparison on one query cache; the toolbar itself shows no volume (removed at user request). Quote, performance, seasonals and technicals follow the panel's selection without borrowing another market's pending quote.
- Forex EUR/USD candles have no volume: the loader borrows Binance EURUSDT volume, falling back to Yahoo 6E=F futures volume because the published server is often refused by Binance.
- Desktop and mobile share IndicatorLibrary, with entries backed by indicator-specs or the existing SMC switches; presets restore existing defaults and never bypass plan/timeframe gates. This avoids decorative or nonfunctional indicator listings.
- New and reset charts default to 30M with no technical indicators and only structural High/Low, BOS/CHoCH, Swing price action and Fresh sweep enabled; saved user choices remain authoritative. The short PA/Sweep hint must stay compact on desktop and phones without changing trade rules.
- Strategies lists only Swing price action and Fresh sweep; withoutZoneStrategies clears retired zone/history/plan overlays even for saved charts. Why: retired strategies must never reappear through old browser settings.
- Terminal and public Ask Jenvu share AskJenvuComposer for identical message-box styling while retaining separate services; Terminal keeps chart context, attachments, voice and history, with pointer-captured dragging and viewport clamping so its narrower panel stays reachable.
- Native vertical/horizontal chart grid creates time/price-aligned blocks without changing candle timestamps; simple High / Low renders labels independently of the wick-linked strategy.
- Time-axis ticks use native adaptive spacing and half-hour-aligned intraday labels; a transparent time-only series extends grid/ticks into future whitespace without adding candles. `chart/presentation.ts` owns future timestamps and candle-open change maths.

- Economic news stays in Technicals & News, never in a chart-top reminder or global calendar toast. Why: keep the chart unobstructed.
- Terminal response controls use AI Elements actions; contextual follow-ups never assert outcomes, and retries replace the prior turn while retaining earlier history and attachments.
- Terminal Seasonals uses per-market history without extra pair buttons; dashboard Overview renders `OverviewSeasonals` beside API credit with URL-backed logo-only market selection and the shared per-market seasonal cache. Keep the main chart market controls independent. The Overview card shows no forecast-disclaimer note, keeps month and year labels at 13px, and puts the selected pair's logo on a white circle.
- The forming-candle bucket has a local boundary clock independent of price changes; preserve closed candles and existing network cadence to avoid late rollover and extra Cloud calls.

- Gold uses the owner-selected free Gate-first feed, not the saved Twelve Data key; retain provider-keyed history to avoid contamination after source changes.

- Pair switch strip uses the Ask Jenvu launcher background (`.terminal-pair-group`) and the selected pair is white in light and grey/white-text in dark (`.ask-jenvu-pair`).
- Drawing tools use a centered 48px rail and 36px buttons with 24px icons; Terminal headers stay compact. Desktop/phone share the same grouped timeframe menu; labels are display-only and never replace timeframe keys.

- Timeframe scroll chrome appears on hover/focus and remains visible on touch; OHLC and indicator legend rows never wrap, and the indicator library permits horizontal scrolling for full names.
- Terminal allowance uses the last server answer when a refresh fails (`cachedAccessAllowed`, tested): a network blip must not wipe indicators or lock Ask Jenvu mid-trade.

- The chart has no top status/OHLC row (pair, feed, Open, Indicative/Real-time badges removed at owner request) and keeps its native grid visible in both looks. Why: owner wants background blocks without the status line.

- Expanded Terminal navigation is full-height at mobile/tablet widths and compact on desktop; use the chart menu as opener and portal the existing appearance control into the top header. Why: keep phone navigation reachable without duplicate menu or theme controls.

- Terminal Ask Jenvu uses desk-position.ts to clamp drag offsets relative to its reference right/bottom anchor, preserving offsets across reopen; use visible body width for scrollbar-safe bounds. Why: default placement and user moves must remain reachable.

- Drawings share selectedIds across rendering, recoloring and keyboard controls; copy anchors through drawing-shortcuts.ts, paste fresh IDs with a visible offset, and skip shortcuts in text fields/dialogs. Why: batch actions must agree without hijacking editing.
- Drawing delete and text input use themed in-app dialogs, never native browser prompts; Terminal portaled popups follow the active look. Why: browser dialogs cannot match the chart theme.
- Keep the Terminal header and standalone chart toolbar at 38px with 26px toolbar controls and 22px pair buttons; move drawing tools with the chart, not the website rail. Why: compact chart chrome must not change the owner's sidebar.

- Keep browser connectivity in TerminalOfflineNotice, separate from market/feed status; subscribe after hydration and clean up events. Why: closed markets must not trigger offline warnings.
- Terminal delete/text dialogs opt into a scoped soft-blur overlay and top-right cancel control; other dialogs retain their overlay. Why: match the chart reference without restyling unrelated screens.
- Fullscreen is an in-window fixed workspace, never the browser Fullscreen API; keep the canvas mounted, hide panels and restore on Escape or the exit notice. Why: preserve chart state and browser chrome.
- FullscreenNotice hides five seconds after each entry, not the chart; Escape remains active to restore panels. Why: keep the chart clear.
- Scope Indicators presentation separately: neither look has a dialog shadow; light uses a transparent unblurred backdrop and pure-white neutral dialog, dark retains its black surface and dimmed unblurred backdrop. Why: keep the chart clear without changing other popups.
- Portaled top-bar menus explicitly scope white text/icons to the active dark dashboard/Terminal; the shared timeframe popup uses black with transparent rows. Why: portals cannot inherit local theme tokens and generic grey popup rules must not box each timeframe.

- Do not expose swing replay/backtest indicators, summary or timed hold reminders; keep normal High/Low and active Entry/SL. Why: owner wants a clean live Terminal, not the historical review layer.

- Terminal surfaces use neutral greys in both looks (scoped token block at the end of `src/styles.css`, grid colours in `CHART_THEMES`); the indicator library uses the original simple category navigation and two-line name/description rows in a compact 540px dialog and never lists invented scripts, authors or popularity counts. Desktop shows the theme switch left of Technicals & News in the chart toolbar; phones keep it in the header slot. Why: owner wants no blue tint and a TradingView-like library without fake entries.
- Chart-only (fullscreen) mode keeps a visible exit button in the bottom range bar: touch screens have no Escape key once the 5-second hint fades.
- The High / Low fresh-swing exit shows an inline dismissible notice over the chart and plays a short generated beep (no audio file); browsers block sound until the page has been clicked. The same exit also raises a browser notification (`showExitNotification` in `chart/exit-alert.ts`, permission asked on the first Terminal click, text shared through `exitNoticeText`) so a background tab is reached. Why: owner wants an audible exit cue without toasts covering the price scale.

- Cache the first observed fresh-swing exit per series and entry, and pass that latched trade to the chart renderer so its Entry/SL cannot reappear during refreshes. Why: one trade needs one exit cue and stays visually exited until the next entry.
