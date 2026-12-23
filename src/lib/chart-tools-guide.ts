// How-to guide for the Terminal's Jenvu SMC tools and indicators.
// One source: the Help Center article (help-content.ts) and the Terminal AI prompt
// (gold-analysis.functions.ts) both read from here, so answers match the docs.

export type ToolGuide = { name: string; what: string; how: string };

export const SMC_TOOL_GUIDES: ToolGuide[] = [
  { name: "PA/Sweep confirmation entry", what: "30M, 45M, 1H and 4H chart guidance after strict closed-candle PA or strong held sweep at a fresh High/Low.", how: "Enter at the close that confirms within the next one or two reaction candles; never use a forming candle for entry. SELL SL is the entry-confirming candle's High; BUY SL is its Low, fixed at entry. On 30M, at +1R manually close 70% of the initial position, keep 30% running and move its stop to Entry. The green Breakeven notice is guidance, not broker execution. Invalid wrong-side stops produce no entry. Exit on the first closed opposite reversal: after a local Low, SELL exits when the next bullish candle holds that Low and closes above its High; BUY mirrors this at a local High. These exit-only turns are provisional, not confirmed fractals or entry evidence. A qualifying displayed opposite High/Low also exits. SL wins if hit first. Old levels hide until new qualifying PA/Sweep confirms another entry. No fixed TP or guaranteed profit; chart guidance does not execute broker orders." },
  { name: "Swing structure", what: "Labels swing highs/lows as HH, HL, LH or LL using a confirmed 10-candle fractal on each side.", how: "Confirmed swings need ten closed candles on each side. An early local LH/HL/HH/LL requires five closed candles on each side and at least one local ATR of closed retreat; it can still move or cancel before ten right candles close; historical confirmed structure remains separate. Qualifying PA or strong held Sweep on the next one or two closed candles may show the candidate earlier, without the ten-candle wait. ZigZag alternation keeps only the visible structural sequence; absorbed historical evidence is not added back as extra High/Low labels. Earlier confirmed structure stays fixed. HH + HL = bullish structure, LH + LL = bearish. Read 4H/1H for bias before lower timeframes." },
  { name: "PA/Sweep Watch", what: "Early closed-candle evidence at a candidate High/Low before its ten-right-candle fractal lock.", how: "Shown only with qualifying PA or strong held sweep evidence on 30M and the supported higher timeframes. Qualifying closed PA/Sweep now displays its High/Low immediately and replaces Watch with its confirmed evidence tag; a retaken wick still invalidates an early candidate. Forming candles cannot confirm evidence. No entries, exits, sounds or emails are triggered by Watch." },
  { name: "Estimated TP1", what: "The active 15M/30M/45M/1H/4H trade's nearest untaken opposing confirmed swing liquidity on the profitable side, known at entry.", how: "BUY targets a confirmed high above entry; SELL targets a confirmed low below entry. If no eligible level exists, no TP1 is drawn. Display only, no automatic target exit or TP2, and no guarantee of reaching it. Entry/SL formulas stay unchanged; exit at the first displayed filtered opposite swing; all levels hide when the trade exits." },
  { name: "Buyer / seller pressure", what: "Shows the % of buyers vs sellers at each swing, from closed candles only.", how: "Above 55% on the reversal side supports the turn; balanced readings mean wait. Pressure never creates Entry/SL/TP." },
  { name: "Swing price action", what: "A tag on fresh highs/lows when a real reversal pattern printed (pin rejection, engulfing or strong reversal) and reversal-side OHLC control reaches at least 55%.", how: "On 30M, 45M, 1H and 4H, requires an actual displayed swing (including an early LH/HL), a leg of at least 1.2 ATR, 60% reversal-side OHLC control and a directional body and displacement of at least 0.35 ATR. Evidence must confirm on the first or second CLOSED reaction candle. The tag is anchored to its displayed High/Low wick, like 1H, not the reaction candle; on these four intervals qualifying evidence creates Entry/SL guidance at the confirming close. Also shows on 45M, 1H, 2H, 4H and 1D, and after Candle 1 confirms, or Candle 2 confirms after a neutral first reaction; the original swing wick must remain intact. No Candle 3 retry. Fewer tags is normal: weak or indecision swings are hidden on purpose." },
  { name: "Fresh sweep (30M / 1H–1D)", what: "Marks when a fresh high/low wicked past the previous 10 candles' extreme and closed back inside.", how: "On 30M, 45M, 1H and 4H only a strong same-candle rejection with a leg of at least 1.2 ATR, 60% reversal-side OHLC control, a directional body and displacement of at least 0.35 ATR and held reclaim is anchored to its displayed High/Low wick after closed-candle confirmation; weak, failed or later reactions stay hidden. On 30M, 45M, 1H and 4H qualifying evidence creates Entry/SL guidance at the confirming close. Sweep or strong sweep confirms on closed Candle 1 or Candle 2: displacement away, reclaim inside the swept level and no original-wick retake. The first confirmation is kept; no late retry. Use it as liquidity taken before a reversal, then wait for structure to confirm." },
  { name: "BOS / CHoCH", what: "BOS = break of structure in the trend direction; CHoCH = change of character, the first break against it.", how: "Only candle closes count, wicks do not. A CHoCH after a sweep is an early reversal warning; a BOS confirms continuation." },
  { name: "Zone + FVG strategy", what: "Draws the newest supply or demand zone that has its own fair value gap (FVG) printed within 5 candles of the swing.", how: "Works on 1M to 1D. Zones form only from confirmed swings with strength 70 or more. Mark the zone on 4H/1H, refine on 15M, wait for price to return and react on 5M/15M. A candle close through the zone or a wick to its stop removes it." },
  { name: "Previous zones & FVG", what: "Faded boxes of the last 10 zones that are no longer live (15M and higher).", how: "Use it to review how past zones played out. They never carry trade levels." },
  { name: "Liquidity sweeps", what: "Equal highs/lows (EQH/EQL) liquidity pools and the NEXT SWEEP target.", how: "A pool is drawn as swept only when the sweep held and scored 80 or more. Untaken pools are where price often runs next." },
  { name: "Liquidity", what: "Nearest buy-side (above highs) and sell-side (below lows) liquidity pools.", how: "Use them as targets or as places to expect a sweep before a reversal." },
  { name: "High / Low strategy", what: "15M, 30M, 45M, 1H and 4H XAU/USD and EUR/USD: after a fresh extreme against ten left candles, Candle 2's far wick becomes the reference. The swing remains provisional until retest confirmation; no future candles are used.", how: "No entry on Candle 2. Any later candle (3, 4, 5 or later, without a count limit) must have a full high-to-low range strictly larger than both the swing candle and Candle 2. Touching Candle 2's high and closing above it then confirms BUY; touching its low and closing below it confirms SELL. Smaller or equal-range crossings leave the setup waiting. SL is fixed at the lowest wick for BUY or highest wick for SELL across Candle 2 through the entry candle inclusive, not Candle 1 or just the entry candle. Exit as soon as the first fresh opposite High/Low label shows after entry (HH/LH for BUY, LL/HL for SELL), as soon as the proper closed-pullback label is displayed, without waiting for ten right candles. Early local swings require five closed candles each side and a one-local-ATR closed retreat; they are not broker-identical or guaranteed permanent. Estimated TP1 is a display-only nearest opposing confirmed liquidity reference known at entry, never guaranteed and never an automatic exit. The Terminal shows an exit notice and sounds once for a new live exit. The separate confirmed 30M PA/Sweep strategy sends Entry/SL, +1R Breakeven (70% close / 30% running) and the chart’s opposite-swing exit emails to active eligible accounts; turn all three on or off in General → Terminal trade emails. A broken swing extreme cancels an unentered setup. Exit hides the old Entry/SL immediately; new levels appear only when another entry qualifies; EXIT labels, the backtest layer and hold reminders are not shown. A less extreme rolling high/low never replaces a pending reference. These are simulated chart signals, not broker fills or verified profit. Not available on 10M or BTC/USD." },
  { name: "High / Low strategy FVGs", what: "Open fair value gaps from the last 3 swing legs and the leg forming now, each drawn as a short box 15 candles wide.", how: "A new gap shows as soon as it forms, even on the live candle. It disappears once price fills it completely or closes beyond its far edge. Display only, no trade levels." },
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
  "In the chart's left rail, the Indicators button opens the indicator list and the Jenvu SMC button opens the SMC tools. Switch each tool on or off; choices are saved.",
  "Pick a timeframe from the Timeframe button. Swing price action and Fresh sweep use strict one/two-closed-candle confirmation on 30M, 45M, 1H and 4H. The High / Low trade strategy and its Entry/SL/TP overlay have been removed. Liquidity pool sweeps stay on 1H–1D; other unavailable switches stay hidden.",
  "Fresh sweep, Swing price action and the Zone + FVG strategy run a set time each UTC day by plan: Free 2 hours, Pro 8, Elite 16, Ultra all day. The Terminal itself is open on every plan, Free included.",
];

export const TOOLS_WORKFLOW = [
  "4H / 1H: read Swing structure and BOS/CHoCH for the bias.",
  "1H–4H: look for a Fresh sweep or Liquidity sweep at a high/low.",
  "15M: find the Zone + FVG zone in the bias direction.",
  "5M / 15M: wait for price to return to the zone and react (price action, CHoCH) before entering.",
  "Size the stop with ATR and start with a small position. No tool guarantees a result.",
];

function lines(list: ToolGuide[]): string {
  return list.map((t) => `- ${t.name}: ${t.what} How to use: ${t.how}`).join("\n");
}

/** Compact text for AI prompts. */
export const CHART_TOOLS_GUIDE_TEXT = `JENVU TERMINAL TOOLS GUIDE (use when the user asks how to use SMC tools or indicators; explain step by step in the user's language):
Where to find them:
${TOOLS_HOW_TO_OPEN.map((s) => `- ${s}`).join("\n")}
SMC tools:
${lines(SMC_TOOL_GUIDES)}
Indicators:
${lines(INDICATOR_GUIDES)}
Suggested workflow:
${TOOLS_WORKFLOW.map((s, i) => `${i + 1}. ${s}`).join("\n")}
Signals are filtered strictly, so fewer marks is normal. Never promise profits or a fixed win rate.`;
