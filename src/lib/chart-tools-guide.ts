import { TERMINAL_STRATEGY_PRIVACY } from "./terminal-strategy-privacy";
// How-to guide for the Terminal's Jenvu SMC tools and indicators.
// One source: the Help Center article (help-content.ts) and the Terminal AI prompt
// (gold-analysis.functions.ts) both read from here, so answers match the docs.

export type ToolGuide = { name: string; what: string; how: string };

export const SMC_TOOL_GUIDES: ToolGuide[] = [
  { name: "PA/Sweep confirmation entry", what: "30M, 45M, 1H, 2H, 3H, 4H, 6H, 12H and 1D chart guidance after strict closed-candle PA or strong held sweep at a fresh High/Low.", how: "Enter at the close that confirms within the next one or two reaction candles; never use a forming candle for entry. On all of these intervals and on XAU/USD, BTC/USD and EUR/USD alike (never below 30M), skip an entry when the confirming candle high-to-low range is at least 2.2 times ATR(14) from the preceding closed candles, excluding that candle itself, OR when its body is at least 85% of its high-to-low range and that range is at least 1.5 times the same ATR. Use the selected market and timeframe's own closed candles, not a fixed dollar size; that swing then shows no Price action or Sweep tag either, only its High/Low label. Entry, SL, trailing and exits are identical on the three markets; the weekly-open wait applies to XAU/USD and EUR/USD, not 24/7 BTC/USD. Keep previously archived results; this filter cannot guarantee avoiding losses or missing no winning trades. SELL SL is the entry-confirming candle's High; BUY SL is its Low, fixed at entry. On these supported intervals, at +1R manually close 70% of the initial position, keep 30% running and move its stop to Entry. At +2R the remaining stop locks +1R, at +3R it locks +2R, continuing one step behind each reached R; the stop never moves backward. The green Breakeven notice is guidance, not broker execution. Invalid wrong-side stops produce no entry. Exit on the first closed opposite reversal: after a local Low, SELL exits when the next bullish candle holds that Low and closes above its High; BUY mirrors this at a local High. These exit-only turns are provisional, not confirmed fractals or entry evidence. A qualifying displayed opposite High/Low also exits. SL wins if hit first. Old levels hide until new qualifying PA/Sweep confirms another entry. No fixed TP or guaranteed profit; chart guidance does not execute broker orders." },
  { name: "Swing structure", what: "Labels swing highs/lows as HH, HL, LH or LL using a confirmed 10-candle fractal on each side.", how: "Confirmed swings need ten closed candles on each side. An early local LH/HL/HH/LL requires five closed candles on each side and at least one local ATR of closed retreat; it can still move or cancel before ten right candles close; historical confirmed structure remains separate. Qualifying PA or strong held Sweep on the next one or two closed candles may show the candidate earlier, without the ten-candle wait. ZigZag alternation keeps only the visible structural sequence; absorbed historical evidence is not added back as extra High/Low labels. Earlier confirmed structure stays fixed. HH + HL = bullish structure, LH + LL = bearish. Read 4H/1H for bias before lower timeframes." },
  { name: "PA/Sweep Watch", what: "Early closed-candle evidence at a candidate High/Low before its ten-right-candle fractal lock.", how: "Shown only with qualifying PA or strong held sweep evidence on 30M and the supported higher timeframes. Qualifying closed PA/Sweep now displays its High/Low immediately and replaces Watch with its confirmed evidence tag; a retaken wick still invalidates an early candidate. Forming candles cannot confirm evidence. No entries, exits, sounds or emails are triggered by Watch." },
  { name: "Estimated TP1", what: "The active 15M/30M/45M/1H/4H trade's nearest untaken opposing confirmed swing liquidity on the profitable side, known at entry.", how: "BUY targets a confirmed high above entry; SELL targets a confirmed low below entry. If no eligible level exists, no TP1 is drawn. Display only, no automatic target exit or TP2, and no guarantee of reaching it. Entry/SL formulas stay unchanged; exit at the first displayed filtered opposite swing; all levels hide when the trade exits." },
  { name: "Buyer / seller pressure", what: "Shows the % of buyers vs sellers at each swing, from closed candles only.", how: "Above 55% on the reversal side supports the turn; balanced readings mean wait. Pressure never creates Entry/SL/TP." },
  { name: "Swing price action", what: "A tag on fresh highs/lows when a real reversal pattern printed (pin rejection, engulfing or strong reversal) and reversal-side OHLC control reaches at least 55%.", how: "On 30M, 45M, 1H, 2H, 3H, 4H, 6H, 12H and 1D, requires an actual displayed swing (including an early LH/HL), a leg of at least 1.2 ATR, 60% reversal-side OHLC control and a directional body and displacement of at least 0.35 ATR. Evidence must confirm on the first or second CLOSED reaction candle. The tag is anchored to its displayed High/Low wick, like 1H, not the reaction candle; on these supported intervals qualifying evidence creates Entry/SL guidance at the confirming close. Also shows on the same supported intervals, and after Candle 1 confirms, or Candle 2 confirms after a neutral first reaction; the original swing wick must remain intact. No Candle 3 retry. Fewer tags is normal: weak or indecision swings are hidden on purpose." },
  { name: "Fresh sweep (30M / 1H–1D)", what: "Marks when a fresh high/low wicked past the previous 10 candles' extreme and closed back inside.", how: "On 30M, 45M, 1H, 2H, 3H, 4H, 6H, 12H and 1D only a strong same-candle rejection with a leg of at least 1.2 ATR, 60% reversal-side OHLC control, a directional body and displacement of at least 0.35 ATR and held reclaim is anchored to its displayed High/Low wick after closed-candle confirmation; weak, failed or later reactions stay hidden. On 30M, 45M, 1H, 2H, 3H, 4H, 6H, 12H and 1D qualifying evidence creates Entry/SL guidance at the confirming close. Sweep or strong sweep confirms on closed Candle 1 or Candle 2: displacement away, reclaim inside the swept level and no original-wick retake. The first confirmation is kept; no late retry. Use it as liquidity taken before a reversal, then wait for structure to confirm." },
  { name: "BOS / CHoCH", what: "BOS = break of structure in the trend direction; CHoCH = change of character, the first break against it.", how: "Only candle closes count, wicks do not. A CHoCH after a sweep is an early reversal warning; a BOS confirms continuation." },
  { name: "Liquidity sweeps", what: "Equal highs/lows (EQH/EQL) liquidity pools and the NEXT SWEEP target.", how: "A pool is drawn as swept only when the sweep held and scored 80 or more. Untaken pools are where price often runs next." },
  { name: "Liquidity", what: "Nearest buy-side (above highs) and sell-side (below lows) liquidity pools.", how: "Use them as targets or as places to expect a sweep before a reversal." },
  { name: "Fresh FVG", what: "The newest unfilled bullish or bearish fair value gap (3-candle imbalance).", how: "Price often returns to fill part of the gap. A close beyond its far edge removes it." },
  { name: "Order blocks", what: "Strict demand/supply blocks: the last opposite candle before a strong move.", how: "Best when they line up with a sweep, an FVG and the higher-timeframe bias." },
];

export const INDICATOR_GUIDES: ToolGuide[] = [
  { name: "Volume / Volume (RVOL + Spike)", what: "Feed volume per candle; RVOL compares it with the last 20 candles (1.5x = High, 2.5x = Ultra).", how: "Spikes at a zone or sweep add weight. Gold trades over the counter, so volume is a feed estimate, not real central order flow." },
  { name: "EMA 20 / 50 / 200, SMA 20", what: "Moving averages of price.", how: "Price above a rising 50/200 favours buys, below a falling one favours sells. EMA 20 shows short-term momentum." },
  { name: "Bollinger Bands", what: "20-bar average with bands 2 standard deviations away.", how: "Tight bands warn a big move is coming; tags of the outer band in a range can mean stretched price." },
  { name: "VWAP", what: "Volume-weighted average price for the session.", how: "Acts as a fair-value line: above it buyers lead, below it sellers lead." },
  { name: "RSI 14", what: "Momentum from 0 to 100.", how: "Above 70 is stretched up, below 30 stretched down. Divergence at a sweep or zone supports a reversal." },
  { name: "MACD 12/26/9", what: "Trend momentum from two EMAs and a signal line.", how: "Crosses and histogram turns confirm momentum shifts; use with structure, not alone." },
  { name: "Support & Resistance", what: "Key levels where price reacted before.", how: "Combine with zones and liquidity to find where price may stall or reverse." },
  { name: "ATR 14", what: "Average candle range (volatility).", how: "Use it to size stops so they sit outside normal noise." },
];

export const TOOLS_HOW_TO_OPEN = [
  "Open the Terminal from the dashboard menu.",
  "The chart toolbar's Indicators button opens the shared indicator library. Choose Strategies for Swing price action and Fresh sweep, or select other indicators and structure tools. Switch each tool on or off; choices are saved.",
  "Pick a timeframe from the Timeframe button. Swing price action and Fresh sweep use strict one/two-closed-candle confirmation on 30M, 45M, 1H, 2H, 3H, 4H, 6H, 12H and 1D. The High / Low trade strategy and its Entry/SL/TP overlay have been removed. Liquidity pool sweeps stay on 1H–1D; other unavailable switches stay hidden.",
  "The current Ultra plan costs $199 per 30-day month and includes 24/7 Terminal access, all indicators and $47 of API credit. An active paid plan is required; market trading hours and API credit requirements still apply. Previously purchased plans keep their original terms until expiry.",
];

export const TOOLS_WORKFLOW = [
  "4H / 1H: read Swing structure and BOS/CHoCH for the bias.",
  "1H–4H: look for a Fresh sweep or Liquidity sweep at a high/low.",
  "30M or a supported higher interval: look for Swing price action or Fresh sweep at a displayed High/Low.",
  "Wait for closed-candle confirmation; respect spike and weekly-open entry pauses. New 30M–1D entries pause at 00:00–06:00 and 12:00–15:00 Pakistan time for XAU/USD, and 21:00–03:00 for EUR/USD. BTC/USD has no daily clock pause. High-impact pair-relevant news blocks new 30M–1D entries from 30 minutes before through 30 minutes after release. News pause · Wait also applies while the live calendar cannot be checked. Existing stops, breakeven, trailing and exits continue during these windows. Choppy / Wait is removed. Fresh FVG is optional context, not a separate strategy.",
  "Size the stop with ATR and start with a small position. No tool guarantees a result.",
];

function lines(list: ToolGuide[]): string {
  return list.map((t) => `- ${t.name}: ${t.what} How to use: ${t.how}`).join("\n");
}

/** Compact text for AI prompts. */
export const CHART_TOOLS_GUIDE_TEXT = `${TERMINAL_STRATEGY_PRIVACY}
JENVU TERMINAL PUBLIC TOOLS GUIDE:
Open Jenvu SMC and Indicators from the left rail. Only describe visible labels and menu navigation for proprietary strategies, not their settings or implementation.
Generic indicators:
${lines(INDICATOR_GUIDES)}
Trading involves risk; no tool guarantees profits.`;
