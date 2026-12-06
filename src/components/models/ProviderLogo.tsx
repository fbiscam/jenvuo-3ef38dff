import claudeLogo from "@/assets/model-logos/claude-color.svg";
import openAiLogo from "@/assets/model-logos/openai.svg";
import geminiLogo from "@/assets/model-logos/gemini-color.svg";
import deepseekLogo from "@/assets/model-logos/deepseek-color.svg";
import qwenLogo from "@/assets/model-logos/qwen-color.svg";
import kimiLogo from "@/assets/model-logos/kimi-color.svg";
import zhipuLogo from "@/assets/model-logos/zhipu-color.svg";
import bytedanceLogo from "@/assets/model-logos/bytedance-color.svg";
import grokLogo from "@/assets/model-logos/grok.svg";
import metaLogo from "@/assets/model-logos/meta-color.svg";
import mistralLogo from "@/assets/model-logos/mistral-color.svg";
import minimaxLogo from "@/assets/model-logos/minimax-color.svg";
import nvidiaLogo from "@/assets/model-logos/nvidia-color.svg";
import { PROVIDERS, type ProviderKey } from "@/lib/model-catalog";
import { cn } from "@/lib/utils";

export const LOGOS: Record<ProviderKey, string> = {
  anthropic: claudeLogo,
  openai: openAiLogo,
  google: geminiLogo,
  deepseek: deepseekLogo,
  qwen: qwenLogo,
  moonshot: kimiLogo,
  zhipu: zhipuLogo,
  bytedance: bytedanceLogo,
  xai: grokLogo,
  meta: metaLogo,
  mistral: mistralLogo,
  minimax: minimaxLogo,
  nvidia: nvidiaLogo,
};

// Black single-colour marks: flip to white on the black theme so they stay visible.
export const MONO_LOGOS = new Set<ProviderKey>(["openai", "xai", "moonshot"]);

export function ProviderLogo({ provider, size = "md", bare = false }: { provider: ProviderKey; size?: "sm" | "md" | "lg"; bare?: boolean }) {
  const box = size === "sm" ? "h-7 w-7 rounded-md" : size === "lg" ? "h-12 w-12 rounded-xl" : "h-9 w-9 rounded-lg";
  return (
    <span className={cn("grid shrink-0 place-items-center", bare ? "h-5 w-5" : cn("border border-gc-line bg-background", box))}>
      <img
        src={LOGOS[provider]}
        alt={`${PROVIDERS[provider].label} logo`}
        className={cn(bare ? "h-[18px] w-[18px] object-contain" : "h-[58%] w-[58%] object-contain", MONO_LOGOS.has(provider) && "dark:invert", provider === "moonshot" && "dark:hue-rotate-180")}
        loading="eager" decoding="async"
      />
    </span>
  );
}

