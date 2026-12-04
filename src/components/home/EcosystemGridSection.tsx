import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiBinance, SiTradingview } from "react-icons/si";
import pythonLogo from "@/assets/platform-logos/python.svg";
import metaTraderLogo from "@/assets/metatrader5-logo.png.asset.json";
import openAiLogo from "@/assets/model-logos/openai.svg";
import claudeLogo from "@/assets/model-logos/claude-color.svg";
import geminiLogo from "@/assets/model-logos/gemini-color.svg";
import deepseekLogo from "@/assets/model-logos/deepseek-color.svg";
import grokLogo from "@/assets/model-logos/grok.svg";
import mistralLogo from "@/assets/model-logos/mistral-color.svg";
import qwenLogo from "@/assets/model-logos/qwen-color.svg";
import metaLogo from "@/assets/model-logos/meta-color.svg";

/*
 * Homepage logo grid (replaces the "Designed to make your trading smarter" cards).
 * Only platforms and model families Jenvu really works with: no customer claims,
 * no invented user counts.
 */
type Tile = {
  name: string;
  icon?: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  /** Official brand color for icon-font logos (omit for black/white brands). */
  color?: string;
  logo?: string;
  /** Mono black logos need inverting on the dark theme. */
  mono?: boolean;
  to?: "/models" | "/docs" | "/insights";
};

const TILES: Tile[] = [
  { name: "MetaTrader 5", logo: metaTraderLogo.url },
  { name: "TradingView", icon: SiTradingview },
  { name: "OpenAI", logo: openAiLogo, mono: true, to: "/models" },
  { name: "Claude", logo: claudeLogo },
  { name: "Binance", icon: SiBinance, color: "#F0B90B" },
  { name: "Gemini", logo: geminiLogo, to: "/models" },
  { name: "Grok", logo: grokLogo, mono: true, to: "/models" },
  { name: "DeepSeek", logo: deepseekLogo },
  { name: "Python", logo: pythonLogo, to: "/docs" },
  { name: "Mistral", logo: mistralLogo },
  { name: "Qwen", logo: qwenLogo, to: "/models" },
  { name: "Meta Llama", logo: metaLogo },
];

function TileBody({ t }: { t: Tile }) {
  return (
    <>
      <span className="flex items-center gap-2 text-foreground">
        {t.icon ? (
          <t.icon className="h-6 w-6" style={t.color ? { color: t.color } : undefined} />
        ) : (
          <img
            src={t.logo}
            alt=""
            width={24}
            height={24}
            loading="lazy"
            decoding="async"
            className={`h-6 w-6 object-contain ${t.mono ? "dark:invert" : ""}`}
          />
        )}
        <span className="whitespace-nowrap text-[17px] font-semibold tracking-tight">{t.name}</span>
      </span>
    </>
  );
}

export function EcosystemGridSection() {
  return (
    <section className="px-5 py-20">
      <div className="mx-auto max-w-7xl">
        <h2 className="max-w-2xl text-3xl font-medium leading-tight tracking-tight text-foreground sm:text-[40px]">
          Join the traders and developers building on top of the forex market.
        </h2>
        <Link
          to="/platform"
          className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-gc-pill px-6 py-3 text-[15px] font-medium text-foreground transition hover:brightness-95"
        >
          Start building with the API <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>

        {/* Explicit tile borders remain visible at fractional column widths. */}
        <div className="mt-14 grid grid-cols-2 overflow-hidden rounded-[18px] border border-border sm:grid-cols-3 lg:grid-cols-6">
          {TILES.map((t) => {
            const cls =
              "group relative flex h-28 items-center justify-center bg-background px-4 transition-colors border-border border-r border-b [&:nth-child(2n)]:border-r-0 [&:nth-last-child(-n+2)]:border-b-0 sm:[&:nth-child(2n)]:border-r sm:[&:nth-child(3n)]:border-r-0 sm:[&:nth-last-child(-n+3)]:border-b-0 lg:[&:nth-child(3n)]:border-r lg:[&:nth-child(6n)]:border-r-0 lg:[&:nth-last-child(-n+6)]:border-b-0";
            return t.to ? (
              <Link key={t.name} to={t.to} aria-label={t.name} className={`${cls} hover:bg-muted/60`}>
                <TileBody t={t} />
              </Link>
            ) : (
              <div key={t.name} className={cls}>
                <TileBody t={t} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
