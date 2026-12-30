/** Short Support page guides that homepage links jump to (support page #id). Titles ≤ 4 words, text ≤ 3 lines. */
export type SupportGuide = { id: string; title: string; text: string };

export const SUPPORT_GUIDES: SupportGuide[] = [
  { id: "jx-bot", title: "JX Bot setup", text: "Gold XAUUSD M30 only, active paid plan required and max 2 IPs per account. MT5 inputs: MyIP and InpMagic only. Get the preset and PDF at jenvu.com/jx-bot; the compiled M30 download awaits demo verification. Never distribute source files." },
  { id: "trading-risk", title: "Trade at own risk", text: "Trading can lose all your capital. The Terminal is educational research, not financial advice. Optional JX Bot executes separately on MT5. You make every trading decision; Jenvu is not liable for trading losses to the fullest extent permitted by law." },
  { id: "refund-policy", title: "No refunds", text: "Plan purchases and renewals are non-refundable, even for unused access, cancellation or trading losses, except where applicable law requires a remedy. Read the Refund Policy before paying." },
  { id: "gold-terminal", title: "Non-repainting gold Terminal", text: "Swing labels, BOS and CHoCH lock in once a candle closes, so the chart history you see never redraws and drag drop." },
  { id: "fair-value-gaps", title: "Fair value gaps", text: "An FVG is a gap price leaves across three candles. Strong zones are paired with FVGs and kept until clearly broken." },
  { id: "fakeout-filters", title: "Sweep fakeout filters", text: "Tiny pokes are ignored. A sweep needs a reclaim and a reversal within two candles; late or failed sweeps are marked." },
  { id: "ai-desk", title: "Jenvu AI desk", text: "Ask about the chart in plain words. The AI answers only that question and says WAIT when the evidence is weak." },
  { id: "ai-models", title: "Top-tier AI models", text: "Chat with text, screenshots or voice. The models read the same chart data you see in the Terminal." },
  { id: "images-studio", title: "Images Studio", text: "Create images with Gemini 3.1 Flash Lite Image by default. Actual reported tokens use your API credit; images appear inside your chat." },
  { id: "renew-plan", title: "Renew your plan", text: "When your plan ends, Billing shows Upgrade plan. Choose a USDT network, get the exact address and submit your transaction ID." },
  { id: "breakeven", title: "30M Breakeven", text: "At +1R, manually close 70% and keep 30% with SL at Entry. Initial SL uses the entry candle extreme; costs and slippage still apply." },
  { id: "terminal-email", title: "30M trade emails", text: "Active eligible accounts receive confirmed XAU/USD PA/Sweep Entry/SL, +1R Breakeven (70% close / 30% running) and the chart’s opposite-swing exit emails. General → Terminal trade emails turns all three on or off; no news or session mail." },
  { id: "rvol", title: "RVOL spike colours", text: "Each volume bar is compared with the 20-candle average. Bright colours mark spikes; the buy/sell split is an estimate." },
  { id: "api-keys", title: "API keys", text: "Create a key in your dashboard and use Jenvu models in your own apps and bots at $9.57 per million tokens." },
  { id: "browser-extension", title: "Browser extension", text: "Add the Jenvu side panel to TradingView so it can read your chart. Install it from the Download page." },
];
