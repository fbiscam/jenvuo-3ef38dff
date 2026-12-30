import { TERMINAL_PLANS } from "./funded-tiers";
import { PLAN_API_KEYS } from "./free-plan";
import { PLAN_API_RPM, dailyTokenLabel } from "./plan-entitlements";
// Builds the knowledge text the "Ask Jenvu" assistant answers from.
// Sources: hand-written core facts + Help Center articles + support guides.
import { collections, type Block } from "@/lib/help-content";
import { ACCOUNT_POLICY } from "./account-policy";
import { TOKEN_RATE_USD_PER_MILLION } from "./token-pricing";
import { SUPPORT_GUIDES } from "@/lib/support-guides";

const CORE_FACTS = `
# Jenvu core facts
- Jenvu is an AI trading platform focused on Gold (XAU/USD), with Bitcoin and EUR/USD charts. Website: jenvu.com. Dashboard: dash.jenvu.com. Sign in: auth.jenvu.com/sign-in. Blog: blogs.jenvu.com. Help: support.jenvu.com. Docs: jenvu.com/docs.
- Scam Protection has been removed and is no longer offered. Legacy news/session/WhatsApp alerts and demo trading accounts are no longer offered. Eligible active Terminal accounts receive confirmed XAU/USD 30M PA/Sweep Entry/SL, +1R Breakeven (70% close / 30% running) and the chart’s opposite-swing exit emails by default; General → Terminal trade emails controls all three. No fixed TP or automatic broker execution from Terminal emails; optional JX Bot executes separately on MT5.
- Main products: Jenvu Terminal, paid News and the API Platform, plus the browser extension and MCP server. JX Bot is included with active paid plans at jenvu.com/jx-bot: Gold XAUUSD M30 only, maximum 2 active IPs per user, one MT5 account per IP. Free, expired and trial accounts do not unlock Bot access. MT5 exposes only MyIP and InpMagic. A source-free setup preset and PDF are available; the M30 compiled EX5 download remains locked pending MetaEditor compilation and demo verification. Never give MQ5/MQH source, private algorithms or a claim of copying-proof security. Broker candles and fills can differ from Terminal.
- The Terminal charts Gold XAU/USD, Bitcoin BTC/USD and EUR/USD. Tools include candlesticks, multiple timeframes, swings, BOS/CHoCH, supply/demand, FVG, liquidity sweeps, BSL/SSL, technical indicators and estimated volume/RVOL. Live swings can move while forming. Gold volume is not centralized real-market order flow. Do not promise signal accuracy, profits or broker-identical candles.
- Plans are monthly only: ${TERMINAL_PLANS.map(t => `${t.name} $${t.price}/month with $${t.credit.toFixed(2)} API credit`).join("; ")}. API credit is a fixed allocation, not the entire payment. Ultra has 24/7 Terminal indicator access with no daily time cap; chart AI requires sufficient API credit and keeps its API token/request limits. Legacy plans and Free retain their existing allowances. Charts remain viewable. API keys: ${TERMINAL_PLANS.map(t => `${t.name} ${PLAN_API_KEYS[t.id]}`).join("; ")}. Existing API request and token limits remain: ${TERMINAL_PLANS.map(t => `${t.name} ${PLAN_API_RPM[t.id]} RPM, ${dailyTokenLabel(t.id)}`).join("; ")}. No yearly billing or separate top-ups.
- Paid News pairs: Pro Gold; Elite Gold + Bitcoin; Ultra Gold + Bitcoin + EUR/USD. Track high-impact calendar events and historical reactions; past movements do not predict guaranteed future results. News is not free on every plan.
- Terminal AI also requires sufficient API credit and remaining token allowance. Actual token usage costs $${TOKEN_RATE_USD_PER_MILLION.toFixed(2)} per million tokens. Exhausted Terminal time locks only the Terminal AI desk, not unrelated API endpoints or dashboard Chat. Failed requests are not charged.
- Access model: Jenvu is invite-only. Public sign-up and new Founding applications are currently closed; do not promise a reopening date. Existing members sign in at auth.jenvu.com/sign-in. The Founding page is jenvu.com/founding. One person may hold only one account.
- Founding offer: there is one Terminal plan, $199/month retail value, 30 days from ID verification, 24/7 Terminal indicators, paid News and $47 API credit. No Pro/Elite choice or separate bonus. Approval alone grants no credit: after ID review, WhatsApp submission and a five-minute team Meet, the plan and credit start automatically with no further step. Existing active members retain their original purchased or granted terms; never claim their legacy plan or balance was automatically upgraded. After the 30-day Founding month ends, access returns to Free; continuing on the paid Terminal plan requires verified payment. Before ID verification, approved members may view dashboard pages but actions such as API keys and Chat stay locked except Billing/Payments. The Terminal remains viewable on Free.
- 30M PA/Sweep trade guidance: Entry is the confirming closed candle close. SL is that entry candle extreme (SELL high, BUY low). At +1R, including a live candle, guide users to manually book 70% of the position and keep 30% running with SL at Entry. This does not send broker orders: the user must update their broker stop. Spread, commission, slippage and gaps can still cause a loss; never promise zero loss or unverified trade statistics.
- Images: Images Studio and Chat use Gemini 3.1 Flash Lite Image by default, a cost-efficient image model. The composer hides its model label. Image requests are charged from actual reported tokens at the same token rate, not a guessed per-image fee. Generation reserves $0.67 first and refunds unused credit; unresolved outcomes keep the reservation and block a duplicate request. Do not claim it is universally the best model.
- Renewal: an expired account shows Upgrade plan in Billing. It opens a compact USDT payment screen with network selection, summary, exact deposit address and transaction ID submission; no plan chooser; Payment history remains visible. Plan access resumes only after verified payment; saved data stays intact.
- Business / B2B: companies, teams, brokers and partners can use "Contact sales" (in the site header, on jenvu.com/contact, or the Contact sales form inside Ask Jenvu) to tell the team what they need.
- Account rules: ${ACCOUNT_POLICY} Shared devices or networks alone do not establish that two applicants are the same person.
- SMC tools and indicators guide: the Terminal's left rail has Jenvu SMC and Indicators menus. Explain any tool step by step from the Help article "How to use SMC tools and indicators" (support.jenvu.com/help/signal-engine/smc-tools-indicators).
- Support: support@jenvu.com, Monday to Friday, 09:00 – 18:00 UTC. Contact form at jenvu.com/contact.
- Developers: create API keys in the dashboard (dash.jenvu.com/api); AI assistants can connect to Jenvu through its MCP server.
- Jenvu gives analysis and education, not financial advice. Trading carries risk. Never promise profits or a fixed win rate.
`;

function blockText(b: Block): string {
  if (b.type === "ul" || b.type === "ol") return b.items.map((i) => `- ${i}`).join("\n");
  if (b.type === "code") return "";
  return b.content;
}

let cached: string | null = null;

export function getJenvuKnowledge(): string {
  if (cached) return cached;
  const parts: string[] = [CORE_FACTS.trim(), "\n# Help Center articles"];
  for (const c of collections) {
    parts.push(`\n## ${c.title}`);
    for (const a of c.articles) {
      const body = a.body.map(blockText).filter(Boolean).join("\n");
      parts.push(`### ${a.title}\n${a.summary}\n${body}`);
    }
  }
  parts.push("\n# Platform guides");
  for (const g of SUPPORT_GUIDES) parts.push(`- ${g.title}: ${g.text}`);
  cached = parts.join("\n").slice(0, 60000);
  return cached;
}

// ---- Question-focused knowledge --------------------------------------------
// Sending all ~26k characters with every question made answers slow (the
// model reads the whole prompt first). Instead send the core facts plus only
// the few sections that match the question's words.

type Section = { text: string; words: Set<string> };
let sections: Section[] | null = null;

const STOP = new Set(
  "the a an and or of to in on for is are what how do does can i you my me it with about this that jenvu be at by from as your".split(" "),
);
const tokenize = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9$+\s/-]/g, " ").split(/[\s/-]+/).filter((w) => w.length > 1 && !STOP.has(w));

function getSections(): Section[] {
  if (sections) return sections;
  const out: string[] = [];
  for (const c of collections) {
    for (const a of c.articles) {
      const body = a.body.map(blockText).filter(Boolean).join("\n");
      out.push(`### ${c.title} — ${a.title}\n${a.summary}\n${body}`);
    }
  }
  for (const g of SUPPORT_GUIDES) out.push(`### Guide — ${g.title}\n${g.text}`);
  sections = out.map((text) => ({ text, words: new Set(tokenize(text)) }));
  return sections;
}

/**
 * Core facts + the best-matching sections for the latest question.
 * `maxChars` budgets the matched sections only: the core facts alone are
 * longer than the old shared budget, which silently dropped every article.
 */
export function getRelevantJenvuKnowledge(question: string, maxChars = 6000): string {
  const q = tokenize(question);
  const scored = getSections()
    .map((s) => {
      const title = s.text.split("\n", 1)[0].toLowerCase();
      let score = 0;
      for (const w of q) {
        if (s.words.has(w)) score += 1;
        if (title.includes(w)) score += 2;
      }
      return { s, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  const parts = [CORE_FACTS.trim()];
  let size = 0;
  for (const { s } of scored) {
    if (size + s.text.length > maxChars) continue;
    parts.push(s.text);
    size += s.text.length;
    if (parts.length > 6) break;
  }
  return parts.join("\n\n");
}
