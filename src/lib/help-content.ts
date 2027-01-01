import { ACCOUNT_POLICY } from "./account-policy";
import { TERMINAL_PLANS } from "./funded-tiers";
import { PLAN_API_KEYS } from "./free-plan";
import { dailyTokenLabel, getPlanApiRpm } from "./plan-entitlements";
const terminalPlan = TERMINAL_PLANS[0]!;
const terminalOffer = `$${terminalPlan.price} monthly with $${terminalPlan.credit} included API credit`;
// Static Help Center content. Edit this file to add/update articles.
// Structure mirrors OpenAI Help (Collections → Articles).
import { INDICATOR_GUIDES, SMC_TOOL_GUIDES, TOOLS_HOW_TO_OPEN, TOOLS_WORKFLOW } from "@/lib/chart-tools-guide";

export type Block =
  | { type: "h2"; content: string }
  | { type: "h3"; content: string }
  | { type: "p"; content: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "note"; tone?: "info" | "tip" | "warn"; content: string }
  | { type: "code"; content: string };

export type Article = {
  slug: string;
  title: string;
  summary: string;
  updatedAt: string; // ISO date
  body: Block[];
};

export type Collection = {
  slug: string;
  title: string;
  description: string;
  // Lucide icon name kept as string label so we map on render
  icon:
    | "Compass"
    | "Puzzle"
    | "LineChart"
    | "CreditCard"
    | "Shield"
    | "Smartphone";
  articles: Article[];

};

export const collections: Collection[] = [
  {
    slug: "getting-started",
    title: "Getting Started",
    description: "New to Jenvu? Start here for the basics.",
    icon: "Compass",
    articles: [
      {slug:'jx-bot-setup',title:'JX Bot Gold M30 receiver',summary:'Ultra bot access, installation, connection and broker protection.',updatedAt:'2027-01-01',body:[
       {type:'p',content:'An active, non-trial Ultra subscription includes JX V4.09 Gold M30 receiver access and two licensed IP registrations. Each IP links to one MT5 account. There is no Jenvu minimum account balance; broker minimum volume still applies.'},
       {type:'ol',items:['Open the dashboard Bot page and register the public IP of the MT5 computer or VPS.','Download the compiled EX5 and setup PDF. Install in MT5, open XAUUSD (broker suffixes supported) on M30 and enable Algo Trading.','Allow https://jenvu.com in MT5 WebRequest and enter the private license and registered IP. Never share broker passwords.','Check the Connected status and Bot Usage account report. A connection outage pauses new entries; broker stops remain in place. Local modifications require MT5 and broker connectivity.']},
       {type:'p',content:'The updated protocol-2 receiver checks every second when requests permit and confirms a matching entry or Terminal structural Exit Now twice. Web-feed SL touches do not close broker positions. Broker prices manage SL, 70% partial at 1R where broker lot steps allow, breakeven and one-R-behind trailing. Online sizing and session settings are admin-only; installing new software capabilities can still require an updated compiled receiver.'},
       {type:'note',tone:'warn',content:'The updated JX V4.09 EX5 and setup guide are available at dash.jenvu.com/botlist. Replace the previous receiver with this download to use online settings. No guarantee of instant fills, no missed trades, exact 70/30 volume, zero loss or uninterrupted connectivity.'}
      ]},
      {
        slug: "what-is-jenvu",
        title: "What is Jenvu AI?",
        summary:
          "Jenvu is an AI-powered trading terminal focused on Gold, Bitcoin and EUR/USD and built on ICT and SMC playbooks.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "Jenvu AI is a chart-aware built-in trading terminal. It analyses market structure, liquidity and bias using institutional ICT (Inner Circle Trader) and SMC (Smart Money Concepts) frameworks, then returns a clear answer with marked zones so you can see exactly what it sees." },
          { type: "p", content: "Think of it as having a senior bullion-desk analyst on call 24/7: ask for a setup on Gold and Jenvu walks the chart aloud, points out the structure shifts, marks the liquidity it's hunting, and only delivers an entry when the confluence meets its A+ bar." },

          { type: "h2", content: "What you can do with Jenvu" },
          { type: "ul", items: [
            "Chat with the terminal like a desk analyst directly from your TradingView chart.",
            "Generate A+ setups on demand for Gold.",
            "Watch the AI mark structure, FVGs, order blocks and liquidity directly on the chart.",
            "Save signals to your dashboard.",
            "Get news context, killzone awareness and bias confirmation before risking capital.",
          ]},

          { type: "h2", content: "Who Jenvu is built for" },
          { type: "p", content: "Jenvu is designed for traders who already understand ICT/SMC fundamentals and want institutional-grade analysis inside TradingView. It's equally useful for beginners learning the playbook because each step is explained in plain English." },

          { type: "note", tone: "info", content: "Jenvu is an analysis tool, not financial advice. You stay in control of every trade — it only suggests a setup when its confluence model is satisfied." },

          { type: "h2", content: "Where to go next" },
          { type: "ul", items: [
            "Read 'How do I create an account?' to set up your profile.",
            "Open 'Generate your first signal' for a 3-click walkthrough.",
            "Read 'Which asset does Jenvu support?' for details about its three supported markets.",
          ]},
        ],
      },
      {
        slug: "create-account",
        title: "Create your account",
        summary: "Jenvu is invite-only. Apply through the Founding Program, or sign in to an existing account.",
        updatedAt: "2026-12-28",
        body: [
          { type: "p", content: `${ACCOUNT_POLICY} New accounts start on Free. An active paid plan or verified, active Founding month is required for Terminal, Chat, Images and API actions; credit alone does not unlock them. The single Terminal plan is ${terminalOffer}, with all indicators, 24/7 access and ${PLAN_API_KEYS.ultra} API keys. It includes news for Gold, Bitcoin and EUR/USD. Profit is not guaranteed.` },

          { type: "h2", content: "Sign in or apply" },
          { type: "ol", items: [
            "Existing members: open auth.jenvu.com/sign-in. Apply at jenvu.com/founding.",
            "Use your existing password or the one-time sign-in code emailed to you.",
            "After signing in, you land on Overview. Account actions follow your current access and verification status.",
          ]},

          { type: "h2", content: "Apply for the Founding Program" },
          { type: "ol", items: [
            "Open the Founding Trader Program page from the top-right of any page.",
            "New applications are currently closed. The program offers one Terminal plan, with $199 monthly retail value and $47 API credit.",
            "Existing applications continue to be reviewed by the team.",
            "If approved, use the secure link in your email to set your password.",
          ]},

          { type: "h2", content: "What happens next" },
          { type: "ul", items: [
            "Approved applicants receive a private account invitation by email.",
            "Your Founding month (30 days) starts on the day your ID is verified.",
            "You can then sign in and access your dashboard and trading terminal.",
          ]},

          { type: "note", tone: "tip", content: "Use a real email — password resets and billing receipts are all sent there." },
        ],
      },
      {
        slug: "first-signal",
        title: "Generate your first signal",
        summary: "From homepage to A+ setup in three clicks.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "Getting your first signal out of Jenvu is intentionally simple. The 7-stage pipeline does the heavy lifting — open your chart and ask the terminal to analyze it." },

          { type: "h2", content: "Step by step" },
          { type: "ol", items: [
            "Open the Jenvu desk from your dashboard.",
            "Confirm the instrument — Gold, Bitcoin or EUR/USD.",
            "Hit 'Analyze'. The terminal reads the active chart and starts building the setup.",
            "Wait while the 7-stage pipeline runs — usually 10–25 seconds.",
            "If the final score is 85+, the setup is graded A+ and entry, stop and targets appear.",
          ]},

          { type: "h2", content: "What you'll see on the chart" },
          { type: "ul", items: [
            "Swing highs and lows marked with HH / HL / LH / LL labels.",
            "BOS (break of structure) and CHoCH (change of character) lines.",
            "Order blocks shaded as supply / demand zones.",
            "Fair Value Gaps highlighted as imbalance bands.",
            "Liquidity pools tagged (PDH, PDL, equal highs / lows).",
          ]},

          { type: "h2", content: "Reviewing the analysis" },
          { type: "p", content: "The terminal explains each step in the chat and marks relevant structure on the chart. Eligible plans also require a second-model senior review before the final result appears." },

          { type: "note", tone: "warn", content: "If the setup scores below 85, Jenvu shows the read but does not issue an entry. Standing aside is a feature — it protects your win rate." },
        ],
      },
      {
        slug: "supported-assets",
        title: "Supported markets",
        summary: "Gold (XAU/USD), Bitcoin (BTC/USD) and Euro (EUR/USD) on the Terminal.",
        updatedAt: "2026-11-03",
        body: [
          { type: "p", content: "The Jenvu Terminal shows three live markets. Switch between them with the pair buttons next to the timeframe controls in the Terminal header." },
          { type: "h2", content: "Supported instruments" },
          { type: "ul", items: [
            "XAU/USD (Gold) — the default chart, updated about once a second.",
            "BTC/USD (Bitcoin) — updated trade by trade, open 24/7.",
            "EUR/USD (Euro) — updated about once a second.",
          ]},
          { type: "p", content: "Candles, drawing tools and the SMC tools (swings, BOS/CHoCH, zones, fair value gaps, liquidity sweeps) work on all three pairs. Gold and EUR/USD close on weekends; Bitcoin keeps trading." },
          { type: "note", tone: "info", content: "Volume shown for gold and EUR/USD comes from the data feed, not from a central exchange, so it is not real market-wide order flow." },
        ],
      },
    ],
  },
  {
    slug: "tradingview-extension",
    title: "Built-in Trading Terminal",
    description: "Open the terminal, chat with AI and analyze live Gold, Bitcoin or EUR/USD charts.",
    icon: "Puzzle",
    articles: [
      {
        slug: "how-to-chat",
        title: "Using AI chat",
        summary: "Ask general questions or request a chart analysis.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "Jenvu works like a familiar AI chat next to your chart. It answers normal questions conversationally and only runs the ICT/SMC engine when you ask it to analyze a chart or trading setup." },

          { type: "h2", content: "Open the terminal" },
          { type: "ol", items: [
            "Sign in and open Dashboard → Terminal.",
            "The live Gold, Bitcoin or EUR/USD chart loads automatically — no install needed.",
            "Click 'Ask With AI' to open the AI panel.",
            "Type a question or ask Jenvu to analyze the current structure.",
          ]},

          { type: "h2", content: "Chat mode and analysis mode" },
          { type: "p", content: "Greetings and general questions stay in chat mode. Requests for a setup, bias or chart review switch Jenvu into ICT/SMC mentor mode and use the live Gold data as context." },

          { type: "h2", content: "Ask naturally" },
          { type: "p", content: "Type into the composer and send your message. You can also attach a chart screenshot or use voice input, and ask follow-up questions in the same conversation without repeating context." },

          { type: "note", tone: "tip", content: "Keep analysis requests specific — 'Review this Gold structure' or 'What is the 30-minute bias?' produces the clearest result." },
        ],
      },
      {
        slug: "extension-troubleshooting",
        title: "Terminal not responding",
        summary: "Chart loading, plan status and wallet balance.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "If the terminal does not respond or the chart fails to load, run through this checklist from top to bottom." },

          { type: "h2", content: "1. Reload the terminal" },
          { type: "ul", items: [
            "Refresh the page so the chart and AI panel reload.",
            "Close and reopen the AI panel from 'Ask With AI'.",
            "Try a different browser or disable blocking add-ons if the chart stays blank.",
          ]},

          { type: "h2", content: "2. Plan and wallet" },
          { type: "ul", items: [
            "Confirm your plan is active on the Billing page.",
            "Check the Usage page for remaining AI wallet balance and daily tokens.",
            "Upgrade your plan if the balance has run out.",
          ]},

          { type: "h2", content: "3. Supported market" },
          { type: "p", content: "Jenvu is tuned for Gold, Bitcoin and EUR/USD on the 30-minute timeframe. Requests about other markets stay in general chat mode." },

          { type: "h2", content: "4. Still stuck" },
          { type: "p", content: "Start a new chat from the History menu in the AI panel, then retry your question. If the issue continues, contact support from the Help Center." },

          { type: "note", tone: "warn", content: "Never share your API key. Revoke it immediately from the dashboard if it is exposed." },
        ],
      },
      {
        slug: "supported-commands",
        title: "What can I ask?",
        summary: "Examples of commands the agent understands.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "Jenvu understands natural language — you don't need fixed phrases. These examples are a good starting point and cover the most common workflows." },

          { type: "h2", content: "Analysis & setups" },
          { type: "code", content: "“Analyze Gold.”\n“Give me an A+ setup on Gold.”\n“What's the Gold bias right now?”\n“Walk me through the 15-minute Gold structure.”" },

          { type: "h2", content: "Risk & news" },
          { type: "code", content: "“Is it safe to trade NFP today?”\n“Any high-impact news in the next hour?”\n“What killzone are we in?”" },

          { type: "h2", content: "ICT & SMC concepts" },
          { type: "code", content: "“Show me the daily order block on Gold.”\n“Where is liquidity resting above price?”\n“Is this a manipulation move or a real BOS?”" },

          { type: "h2", content: "Account & app" },
          { type: "code", content: "“How many credits do I have left?”\n“Open my saved signals.”\n“Take me to billing.”" },

          { type: "note", tone: "tip", content: "If Jenvu misunderstands, just rephrase and ask again — there is no penalty and follow-ups are answered in the same thread." },
        ],
      },
    ],
  },
  {
    slug: "signal-engine",
    title: "Signal Engine",
    description: "How signals are generated, scored and narrated.",
    icon: "LineChart",
    articles: [
      { slug: "chat-images-and-terminal-updates", title: "Images, Chat and current Terminal guidance", summary: "Image generation, chat controls, 30M risk guidance and email updates.", updatedAt: "2026-12-23", body: [
        { type: "h2", content: "Create images" },
        { type: "p", content: "Images Studio and Chat use Gemini 3.1 Flash Lite Image by default, a cost-efficient model. The composer does not show its model name. Describe your image, select a style if desired and send. Generated images appear inline; only code opens a side editor. Image usage is charged using actual reported tokens, at $9.57 per million tokens. At least $0.67 available credit is reserved before generation; only actual tokens are charged and the unused amount is returned. An unresolved request retains its own reservation until reconciliation; it does not impose an account-wide image lock. Active product access is required." },
        { type: "h2", content: "Chat and settings" },
        { type: "p", content: "Replies use regular text rather than bold. The composer grows up to four visible lines, then scrolls inside; model and voice controls stay contained. Model menus still scroll with wheel or touch without a visible scrollbar. General and Personal use consistent rounded sections. Documents verification keeps the heading and status stable. Keyboard shortcuts scroll within their compact dialog." },
        { type: "h2", content: "30M risk guidance" },
        { type: "p", content: "Strict Price Action or held Sweep confirms on a closed reaction candle. Entry is its close; the initial stop uses that entry candle's high for SELL or low for BUY. At +1R manually close 70% of the initial position, keep 30% running and move its SL to Entry. The green Breakeven notice is guidance only; Jenvu does not execute broker orders. Costs, gaps and slippage may still produce losses." },
        { type: "h2", content: "30M trade emails" },
        { type: "p", content: "Eligible active accounts receive confirmed XAU/USD 30M PA/Sweep Entry/SL, +1R Breakeven (70% close / 30% running) and the chart’s opposite-swing exit email updates by default. Turn all three on or off in General → Terminal trade emails. There is no fixed TP or automatic broker execution. Expired and Free accounts do not receive them. News/session/WhatsApp alerts are not restored. Emails can arrive after the chart close and are not broker fills or guaranteed entry prices." },
      ] },

      {
        slug: "how-signals-are-generated",
        title: "How are signals generated?",
        summary: "A 7-stage deterministic pipeline blending price action with LLM reasoning.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "Every Jenvu signal goes through the same 7-stage pipeline. The first six stages are deterministic — pure TypeScript over candle data — so the same input always produces the same read. Only the final narration stage uses an LLM, and even there the model is constrained to describe what the deterministic stages already detected." },

          { type: "h2", content: "The 7 stages" },
          { type: "ol", items: [
            "Multi-timeframe candle ingestion — 1H for context, 15M for execution.",
            "Swing detection and structure mapping — HH / HL / LH / LL.",
            "BOS (break of structure) and CHoCH (change of character) detection.",
            "Fair Value Gaps and Order Block identification.",
            "Liquidity pool mapping — PDH / PDL, equal highs / lows, session sweeps.",
            "Premium/Discount zoning + killzone overlay + weighted scoring.",
            "LLM narration synced with the chart markings from stages 2–6.",
          ]},

          { type: "h2", content: "Why deterministic + LLM" },
          { type: "p", content: "Pure LLM signals hallucinate. Pure rule-based signals can't explain themselves. Jenvu's hybrid keeps the analysis grounded in measurable price action while letting the agent speak to you like a human analyst." },

          { type: "note", tone: "info", content: "Scoring weights are tuned specifically for Gold — DXY correlation, real yields and LBMA London fix flows carry the most weight." },
        ],
      },
      {
        slug: "a-plus-grading",
        title: "What makes A+ setups",
        summary: "The grade is reserved for high-confluence trades that pass every gate.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "A+ is not a marketing label — it's a hard threshold. A setup is only graded A+ when every one of the following gates passes and the weighted score lands at 85 or above out of 100." },

          { type: "h2", content: "The gates" },
          { type: "ul", items: [
            "Higher-timeframe bias is clearly defined (no consolidation).",
            "Structure on the execution timeframe agrees with HTF bias.",
            "A clean liquidity sweep precedes the entry zone.",
            "Price is in the correct premium/discount half for the direction.",
            "Trade falls inside an institutional killzone (London or NY).",
            "No high-impact red-folder news within the next 30 minutes.",
          ]},

          { type: "h2", content: "Why we stand aside often" },
          { type: "p", content: "Most setups don't pass every gate. That's by design — Jenvu's job is to protect your equity curve, not to keep you constantly in the market. If you see fewer A+ signals on quiet days, that's the engine working correctly." },

          { type: "note", tone: "tip", content: "Lower-grade reads (B and C) are useful for context, education and journal review — just don't trade them blind." },
        ],
      },
      {
        slug: "market-closed",
        title: "When markets close",
        summary: "You'll see a MARKET CLOSED badge — no live entries are issued.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "Gold follows the OTC bullion week — Sunday open in Sydney through Friday New York close, with a daily 60-minute settlement break. When you request analysis outside its trading window, Jenvu detects it and adapts." },

          { type: "h2", content: "What you'll see" },
          { type: "ul", items: [
            "A red 'MARKET CLOSED' badge above the chart.",
            "Last-known price displayed without a live tick.",
            "Structure analysis still runs so you can study the chart.",
            "Entry, stop loss and take profit are intentionally hidden — those levels would be stale by the next open.",
          ]},

          { type: "h2", content: "Sessions reference" },
          { type: "ul", items: [
            "Spot Gold: Sunday 22:00 UTC → Friday 22:00 UTC.",
            "LBMA London Gold fix: 10:30 & 15:00 GMT (highest liquidity).",
            "COMEX open (NY AM): 12:30 – 15:00 GMT.",
            "Daily settlement break: 21:00 – 22:00 UTC.",
          ]},

          { type: "note", tone: "info", content: "If you want to plan the next session in advance, ask Jenvu for 'tomorrow's London bias on Gold' — it'll build a HTF read without issuing a live signal." },
        ],
      },
      {
        slug: "smc-tools-indicators",
        title: "How to use SMC tools and indicators",
        summary: "What each Jenvu SMC tool and chart indicator shows, where to switch it on, and a simple workflow.",
        updatedAt: "2026-12-28",
        body: [
          { type: "p", content: "The Terminal offers Fresh sweep and Swing price action, structural High/Low and BOS/CHoCH, plus standalone indicators such as Fresh FVG, RSI and moving averages. Use the chart menus to select available tools. This guide explains their purpose without exposing private strategy rules." },
          { type: "h2", content: "Where to find them" },
          { type: "ol", items: TOOLS_HOW_TO_OPEN },
          { type: "h2", content: "Jenvu SMC tools" },
          { type: "ul", items: SMC_TOOL_GUIDES.map((t) => `${t.name}: ${t.what} How to use: ${t.how}`) },
          { type: "h2", content: "Indicators" },
          { type: "ul", items: INDICATOR_GUIDES.map((t) => `${t.name}: ${t.what} How to use: ${t.how}`) },
          { type: "h2", content: "A simple workflow" },
          { type: "ol", items: TOOLS_WORKFLOW },
          { type: "note", tone: "info", content: "Signals are filtered strictly to cut fakeouts, so you will see fewer marks than on other charts. That is expected. No tool guarantees a win — start small and use a stop on every trade." },
        ],
      },
    ],
  },
  {
    slug: "plans-credits-billing",
    title: "Plans, Credits & Billing",
    description: "Pricing, credit usage and subscription.",
    icon: "CreditCard",
    articles: [
      {
        slug: "plans-overview",
        title: "Plan comparison",
        summary: "One Terminal subscription, included API credit and active-plan access.",
        updatedAt: "2026-12-28",
        body: [
          { type: "p", content: `The current offer is one Terminal plan: ${terminalOffer}. Older plans are not offered for new purchases; existing subscriptions and already-created payment orders retain their agreed terms.` },
          { type: "h2", content: `Terminal — $${terminalPlan.price} / month` },
          { type: "ul", items: [
            "24/7 Terminal access with all available indicators.",
            "Fresh sweep and Swing price action on Gold, Bitcoin and EUR/USD.",
            "Chat, Images and the Terminal AI desk, charged from available credit.",
            `$${terminalPlan.credit} API credit included with each approved plan period.`,
            `${PLAN_API_KEYS.ultra} API keys, ${getPlanApiRpm('ultra')} requests per minute and ${dailyTokenLabel('ultra')}.`,
            "News for Gold, Bitcoin and EUR/USD.",
          ]},
          { type: "h2", content: "Free and expired accounts" },
          { type: "p", content: "Signing in does not by itself unlock products. Terminal, Chat, Images and API actions require an active paid plan or active verified Founding access. A credit balance alone cannot unlock them. Account settings, payment history and saved data remain available." },
          { type: "h2", content: "Credit and daily usage" },
          { type: "ul", items: [
            "AI usage is charged from your USD credit using the reported token usage. Check Usage for deductions and remaining limits.",
            "Your available daily allowance is limited by both your plan and your balance; it resets at 00:00 UTC.",
            "Included and promotional credits follow their recorded expiry; credit lots last no longer than 30 days and the oldest is spent first.",
            "Credit top-ups are not sold. Payments offers the current plan; team approval is required before it activates.",
          ]},
          { type: "note", tone: "info", content: "See Pricing for the current offer and Payments for your quote. This comparison does not replace the terms of older subscriptions or pending orders. No trading result is guaranteed." },
        ],
      },

      {
        slug: "credit-costs",
        title: "How scans are counted",
        summary: "Only BUY / SELL signals draw from your USD wallet.",
        updatedAt: "2026-12-28",
        body: [
          { type: "p", content: "AI chat and analysis are charged only for the tokens actually processed at $9.57 per 1,000,000 tokens. There is no fixed per-request fee, and failed requests are free." },

          { type: "h2", content: "What counts as a scan" },
          { type: "ul", items: [
            "Signal analysis returning BUY or SELL — deducted from wallet at real cost.",
            "Signal returning WAIT (dead market) — free.",
            "AI terminal chat or analysis — actual prompt and reply tokens at $9.57 per 1,000,000 tokens.",
            "Senior review — its actual tokens are added at the same token rate, with no fixed fee.",
          ]},

          { type: "h2", content: "How wallets refresh" },
          { type: "ul", items: [
            `Current Terminal plan: $${terminalPlan.credit} API credit for each approved plan period.`,
            "Historical plans retain their agreed credit amounts; Free credit alone does not unlock products.",
            "Plan credit expires 30 days after it is added (Founding credit too). The oldest credit is spent first.",
          ]},
          { type: "h2", content: "Daily token usage" },
          { type: "ul", items: [
            "Every request consumes tokens from a shared daily allowance capped by your plan (the current Terminal plan: 2M tokens per UTC day; historical plans retain their own limits).",
            "Your current wallet balance sets the available amount at $9.57 per 1,000,000 tokens, up to the plan ceiling.",
            "For example, a $9.57 balance provides one complete 1M-token block; below $9.57, the allowance scales down proportionally, so $1 provides about 104K tokens.",
            "New plan credit updates the available limit automatically, while spending that reduces your balance can also reduce it.",
            "Credit added with a promo code counts exactly like a paid top-up — same $9.57 = 1M rule, same plan ceiling.",
            "The allowance resets at 00:00 UTC every day.",
            "Once the daily allowance is used up, requests are refused until the reset.",
          ]},

          { type: "note", tone: "tip", content: "Track usage live from Dashboard → Usage. The API Keys tab shows a daily limit bar plus tokens, requests and cost per key for today." },
        ],
      },
      {
        slug: "terminal-credits",
        title: "Terminal: what's included and what uses credits",
        summary: "Charts and tools are included with Terminal access; only AI replies use credits.",
        updatedAt: "2026-12-28",
        body: [
          { type: "p", content: "Terminal requires active paid or verified Founding access. The current $199 monthly plan includes 24/7 Terminal, all indicators and $47 API credit. For existing Founding members, ID review, their WhatsApp submission and a team-confirmed five-minute Meet start the 30-day plan and credit; previously verified members remain exempt from the new Meet step. After expiry, products lock until a plan payment is approved. Settings, payment history and saved data remain available. New Founding applications are closed." },
          { type: "p", content: "With Terminal access you can use the chart as much as you like. Only AI features use credits, because each AI reply has a real processing cost. Every charge is checked and deducted on Jenvu's servers before an answer is returned, so it cannot be skipped from the browser." },
          { type: "h2", content: "Included with Terminal access (no credits)" },
          { type: "ul", items: [
            "Live Gold, Bitcoin and EUR/USD prices, candles and all timeframes.",
            "Indicators (RSI, MACD, EMA, Bollinger Bands, ATR, VWAP and more).",
            "SMC tools: swings, BOS/CHoCH, supply and demand zones, fair value gaps and liquidity sweeps.",
            "The two supported strategies: Fresh sweep and Swing price action. Fresh FVG remains a standalone indicator.",
            "Drawing tools, candle timer, news and economic events.",
          ]},
          { type: "h2", content: "Uses credits" },
          { type: "ul", items: [
            "Ask AI / AI desk chat about the chart, including chart images you attach.",
            "Voice questions answered by the AI.",
            "Signal scans that return BUY or SELL (WAIT results are free).",
          ]},
          { type: "h2", content: "How much it costs" },
          { type: "ul", items: [
            "AI replies are charged only for the tokens actually used: $9.57 per 1,000,000 tokens. There is no fixed fee per question, and failed requests are free.",
            "Your balance and the rate are shown under the Terminal chat box.",
            "The current Terminal plan has a 2M-token daily allowance, also limited by available credit; it resets at 00:00 UTC.",
            "AI chat requires an active paid plan or active verified Founding access.",
          ]},
          { type: "h2", content: "When credits run out" },
          { type: "ul", items: [
            "The AI desk tells you your balance is too low and stops answering until your plan credit renews or you upgrade.",
            "Charts, indicators, zones and other tools keep working.",
            "Your plan adds API credit on each billing date; upgrade from Dashboard → Payments for more.",
          ]},
          { type: "note", tone: "tip", content: "See exactly what each reply cost on Dashboard → Usage." },
        ],
      },
      {
        slug: "api-keys",
        title: "API keys and limits",
        summary: "Create a Jenvu API key, use it anywhere, and track its daily token quota.",
        updatedAt: "2026-12-28",
        body: [
          { type: "p", content: "A Jenvu API key lets you use Jenvu outside the built-in trading terminal — from your own scripts, apps or any OpenAI-compatible client. Creating and using keys requires active product access; Free or expired credit alone does not unlock the API." },

          { type: "h2", content: "Create a key" },
          { type: "ol", items: [
            "Open Dashboard → API Keys.",
            "Click 'Create key' and give it a name.",
            "Copy the key immediately — it is shown once and never stored in plain text.",
            "Revoke or delete a key any time from the same page.",
          ]},

          { type: "h2", content: "How many keys you get" },
          { type: "ul", items: [
            `Current Terminal plan — ${PLAN_API_KEYS.ultra} API keys, ${getPlanApiRpm("ultra")} requests a minute.`,
            "Existing historical subscriptions keep their own limits; see your API Keys page.",
          ]},

          { type: "h2", content: "Quota and limits" },
          { type: "ul", items: [
            "All keys on your account share one daily token allowance capped by the plan (the current Terminal plan: 2M tokens per UTC day; historical plans retain their own limits).",
            "The available limit is calculated from the current wallet at $9.57 per 1,000,000 tokens, without exceeding the plan ceiling.",
            "A $9.57 balance provides one complete 1M-token block. If the balance falls below $9.57, the quota scales proportionally; $1 provides about 104K tokens.",
            "Plan credit, promo-code credit and usage automatically update this number across the dashboard and Usage page.",
            "Requests over the daily limit are rejected with a rate-limit error explaining when it resets.",
            "If your wallet balance reaches zero, requests are rejected until your plan renews or you upgrade.",
          ]},

          { type: "h2", content: "Where usage is shown" },
          { type: "ul", items: [
            "Dashboard → Usage → API Keys: daily limit bar, tokens used today, share of the limit and today's cost per key.",
            "Dashboard overview: a 'Daily limit' tile with your plan's token allowance and progress.",
          ]},

          { type: "note", tone: "warn", content: "Treat your key like a password. If it leaks, revoke it on the API Keys page — revoked keys stop working immediately." },
        ],
      },
      {
        slug: "api-endpoint",
        title: "Jenvu API endpoint",
        summary: "OpenAI-compatible chat completions endpoint you can call from any client.",
        updatedAt: "2026-09-18",
        body: [
          { type: "p", content: "Jenvu exposes an OpenAI-compatible endpoint, so most existing SDKs and tools work by simply changing the base URL and key." },

          { type: "h2", content: "Base URL" },
          { type: "code", content: "https://jenvu.com/api/public/v1" },

          { type: "h2", content: "Example request" },
          { type: "code", content: "curl https://jenvu.com/api/public/v1/chat/completions \\\n  -H \"Authorization: Bearer YOUR_JENVU_KEY\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n    \"model\": \"claude-sonnet-4.5\",\n    \"messages\": [{\"role\": \"user\", \"content\": \"Give me the Gold bias\"}]\n  }'" },

          { type: "h2", content: "Available models" },
          { type: "ul", items: [
            "claude-sonnet-4.5 — deep reasoning, analysis and chart/image input.",
            "claude-haiku-4.5 — fast conversational replies.",
            "glm-5 — text-only alternative reasoning model.",
          ]},

          { type: "h2", content: "Response details" },
          { type: "ul", items: [
            "Standard OpenAI-style choices and usage fields.",
            "An extra 'jenvu' object with your daily token limit, tokens used today and plan.",
            "GET /v1/models lists the available model aliases.",
          ]},

          { type: "h2", content: "Errors you may see" },
          { type: "ul", items: [
            "401 — missing or invalid key.",
            "402 — wallet balance too low.",
            "403 — your plan does not include API access.",
            "429 — daily token limit reached; it resets at 00:00 UTC.",
          ]},

          { type: "note", tone: "info", content: "Every API call counts toward the same daily token allowance and wallet as the terminal, and appears on the Usage page." },
        ],
      },

      {
        slug: "upgrade-cancel",
        title: "Buy, renew or cancel",
        summary: "Manage your plan from the Dashboard → Billing tab.",
        updatedAt: "2026-12-23",
        body: [
          { type: "p", content: "All plan changes happen from one place. There's no email back-and-forth and no waiting on support." },

          { type: "h2", content: "Upgrade" },
          { type: "ol", items: [
            "Open your Dashboard.",
            "Switch to the Billing tab.",
            "Pick the Terminal plan and confirm payment.",
            "Your plan and included API credit activate after payment is verified.",
          ]},

          { type: "h2", content: "Renew an ended plan" },
          { type: "ol", items: ["Open Dashboard → Billing and choose Upgrade plan.", "Choose USDT on Tron (TRC-20), BNB Smart Chain or Ethereum in the compact payment view.", "Choose Pay now to get the exact amount and deposit address; send only on the selected network.", "Submit the transaction ID. Access resumes after verified payment. Plan selection is omitted; Payment history remains below Network and Summary."] },
          { type: "h2", content: "Cancel" },
          { type: "p", content: "An active plan shows Cancel plan in Billing. Read the confirmation before cancelling. Existing chats, keys and billing records are not deleted. Expired product access stays locked until renewal; settings and payment remain available." },
        ],
      },
    ],
  },
  {
    slug: "account-security",
    title: "Account & Security",
    description: "Sign-in, password resets and data privacy.",
    icon: "Shield",
    articles: [
      {
        slug: "reset-password",
        title: "Reset your password",
        summary: "Use the 'Forgot password' link on the sign-in page.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "If you can't remember your password, you can reset it yourself in under a minute without contacting support." },

          { type: "h2", content: "Steps" },
          { type: "ol", items: [
            "Open the Sign In page.",
            "Click 'Forgot password' under the password field.",
            "Enter the email you signed up with.",
            "Check your inbox for a secure reset link from Jenvu.",
            "Click the link, choose a new password and sign in.",
          ]},

          { type: "note", tone: "warn", content: "Reset links expire after 60 minutes for security. If yours has expired, just request a new one — there is no limit." },

          { type: "h2", content: "Not receiving the email?" },
          { type: "ul", items: [
            "Check your Spam / Promotions folders.",
            "Confirm you used the same email address you signed up with.",
            "Add support@jenvu.com to your contacts and try again.",
          ]},
        ],
      },
      {
        slug: "change-email",
        title: "Change your email",
        summary: "Update your account email from the Profile tab.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "You can move your account to a new email address yourself. Your signals, credits and billing history move with you." },

          { type: "h2", content: "Steps" },
          { type: "ol", items: [
            "Open Dashboard → Profile.",
            "Click the email field and type your new address.",
            "Hit 'Save'.",
            "Check the new inbox for a confirmation link from Jenvu.",
            "Click the link to complete the change.",
          ]},

          { type: "note", tone: "info", content: "Until you click the confirmation link, your old email remains active so you don't get locked out by a typo." },
        ],
      },
      {
        slug: "delete-account",
        title: "Delete your account",
        summary: "Account deletion is permanent and removes all saved data.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "Account deletion is permanent. We remove your profile, saved signals, journal entries and billing history. This action cannot be reversed." },

          { type: "h2", content: "How to request deletion" },
          { type: "ol", items: [
            "Email support@jenvu.com from the address on your account.",
            "Use the subject line 'Delete account'.",
            "We reply within one business day to confirm.",
            "Deletion completes within 7 days of your confirmation.",
          ]},

          { type: "note", tone: "warn", content: "If you have an active subscription, cancel it from Dashboard → Billing first. Otherwise your card may be charged on the next renewal before the deletion request lands." },

          { type: "h2", content: "Prefer to pause instead?" },
          { type: "p", content: "If you only want a break, downgrade to Free from Dashboard → Billing. Your account stays put and you can come back any time." },
        ],
      },
      {
        slug: "data-privacy",
        title: "How data is handled",
        summary: "See our Privacy Policy for the full breakdown.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "We only collect and retain the minimum data needed to run your account, and generate analysis. We do not sell user data and we don't share it with advertisers." },

          { type: "h2", content: "What we store" },
          { type: "ul", items: [
            "Your name, email and authentication tokens.",
            "Saved signals and journal entries.",
            "Billing metadata (plan, credits, invoice references).",
            "Anonymous product analytics (page views, error logs).",
          ]},

          { type: "h2", content: "What we don't store" },
          { type: "ul", items: [
            "Background browsing activity outside the active TradingView analysis request.",
            "Payment card numbers — handled by our PCI-compliant processor.",
            "Cross-site tracking identifiers.",
          ]},

          { type: "note", tone: "info", content: "For the full legal text — retention windows, sub-processors and your rights under GDPR / CCPA — see the Privacy Policy linked in the footer." },
        ],
      },
    ],
  },
  {
    slug: "mobile-app",
    title: "Mobile App",
    description: "iOS and Android — install and sign in.",
    icon: "Smartphone",
    articles: [
      {
        slug: "install",
        title: "Install the mobile app",
        summary: "Download links are on the Download page.",
        updatedAt: "2026-06-30",
        body: [
          { type: "p", content: "Jenvu's mobile companions keep your saved signals and account status available away from your TradingView workstation." },

          { type: "h2", content: "Download" },
          { type: "ol", items: [
            "Open jenvu.com/download on your phone.",
            "Tap the App Store or Google Play badge for your device.",
            "Install, open the app and sign in with the same account you use on the web.",
          ]},

          { type: "h2", content: "First-launch permissions" },
          { type: "ul", items: [
            "Notifications — for account and billing messages.",
            "Network access — required to sync signals and account status.",
            "Haptics — automatic, no prompt.",
          ]},

          { type: "note", tone: "tip", content: "Accept all three on first launch. You can always tighten them later in your phone's settings without losing data." },
        ],
      },
    ],
  },
];

export function findCollection(slug: string) {
  return collections.find((c) => c.slug === slug) ?? null;
}

export function findArticle(collectionSlug: string, articleSlug: string) {
  const col = findCollection(collectionSlug);
  if (!col) return null;
  const article = col.articles.find((a) => a.slug === articleSlug) ?? null;
  return article ? { collection: col, article } : null;
}

export function allArticles(): Array<{ collection: Collection; article: Article }> {
  return collections.flatMap((c) => c.articles.map((a) => ({ collection: c, article: a })));
}
