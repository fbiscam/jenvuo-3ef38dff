import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import {
  Braces,
  Check,
  Code2,
  Copy,
  Cpu,
  FileText,
  Globe2,
  Image as ImageIcon,
  KeyRound,
  LineChart,
  MessageSquare,
  ShieldCheck,
  Waypoints,
} from "lucide-react";

import { InternalActionLink, type PublicRoute } from "@/components/site/action-link";
import {
  BiosecurityArtwork,
  FieldWave,
  FunnelArtwork,
  LoopArtwork,
  TunnelArtwork,
} from "@/components/site/dotted-graphics";
import { CheckList, NOTCH, SectionLabel, SitePage, WaveHero } from "@/components/site/page-primitives";
import { Reveal } from "@/components/site/reveal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { highlight } from "@/components/dashboard/CodeHighlight";
import curlLogo from "@/assets/platform-logos/curl.svg";
import pythonLogo from "@/assets/platform-logos/python.svg";
import nodeLogo from "@/assets/platform-logos/nodejs.svg";
import openaiLogo from "@/assets/platform-logos/openai.svg";
import { useAuthUser } from "@/hooks/useAuthUser";
import { DISPLAY_MODEL_CATALOG, PRICE_PER_MILLION, type CatalogModel } from "@/lib/model-catalog";

export const Route = createFileRoute("/platform")({
  head: () => ({
    meta: [
      { title: "Jenvu API Platform — AI Keys, Chat & Trading Code" },
      {
        name: "description",
        content: "Access AI models with a Jenvu API key or use Chat for trading scripts, bot code, images, graphics and documents. Not a full-app or workflow builder.",
      },
      { property: "og:title", content: "Jenvu API Platform — AI Keys, Chat & Trading Code" },
      {
        property: "og:description",
        content: "AI API keys and Chat for trading scripts, bot code, images, graphics and documents — not a full-app or workflow builder.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://jenvu.com/platform" },
    ],
    links: [{ rel: "canonical", href: "https://jenvu.com/platform" }],
  }),
  component: PlatformPage,
});

const capabilities = [
  { icon: Braces, label: "OpenAI-compatible" },
  { icon: MessageSquare, label: "Streaming replies" },
  { icon: ImageIcon, label: "Vision models" },
  { icon: KeyRound, label: "Key controls" },
];

const featuredModels = ["claude-fable-5.1", "claude-opus-5.5", "gpt-5.5-pro", "gemini-3.1-pro"]
  .map((id) => DISPLAY_MODEL_CATALOG.find((model) => model.id === id))
  .filter((model): model is CatalogModel => Boolean(model));

const controls = [
  {
    title: "Keys",
    icon: KeyRound,
    items: ["Create, rotate and delete keys", "Restrict each key to selected models", "Keep secrets in your own environment"],
  },
  {
    title: "Oversight",
    icon: LineChart,
    items: ["Usage and spend per key", "Clear daily plan allowances", "Visible request errors and status"],
  },
  {
    title: "Support",
    icon: ShieldCheck,
    items: ["Help center and API guides", "Sales help for higher volumes", "Quick answers from Ask Jenvu"],
  },
];

const useCases: Array<{
  title: string;
  icon: typeof Code2;
  description: string;
  to: PublicRoute;
}> = [
  { title: "Trading scripts", icon: Code2, description: "Draft, explain and refactor strategy or bot code in your own tools.", to: "/docs" },
  { title: "Chart research", icon: LineChart, description: "Use vision-enabled models to inspect charts, screenshots and market.", to: "/models" },
  { title: "Documents & images", icon: FileText, description: "Summarize documents and generate creative assets where supported.", to: "/models" },
  { title: "Structured responses", icon: Braces, description: "Return consistent model output for your own research software.", to: "/docs" },
];

const CODE = `curl https://jenvu.com/api/public/v1/chat/completions \\
  -H "Authorization: Bearer $JENVU_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "gpt-5.5",
    "messages": [{"role": "user", "content": "Explain gold liquidity"}]
  }'`;

const CODE_EXAMPLES = [
  { id: "curl", label: "cURL", logo: curlLogo, mono: true, file: "request.sh", code: CODE },
  { id: "python", label: "Python", logo: pythonLogo, mono: false, file: "request.py", code: `import os
import requests

response = requests.post(
    "https://jenvu.com/api/public/v1/chat/completions",
    headers={"Authorization": f"Bearer {os.environ['JENVU_API_KEY']}"},
    json={
        "model": "gpt-5.5",
        "messages": [{"role": "user", "content": "Explain gold liquidity"}]
    }
)
response.raise_for_status()
print(response.json()["choices"][0]["message"]["content"])` },
  { id: "node", label: "Node.js", logo: nodeLogo, mono: false, file: "request.mjs", code: `const response = await fetch(
  "https://jenvu.com/api/public/v1/chat/completions",
  {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.JENVU_API_KEY}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-5.5",
      messages: [{ role: "user", content: "Explain gold liquidity" }],
    }),
  }
);
if (!response.ok) throw new Error(\`HTTP \${response.status}\`);
const data = await response.json();
console.log(data.choices[0].message.content);` },
  { id: "openai", label: "OpenAI SDK", logo: openaiLogo, mono: true, file: "request.py", code: `import os
from openai import OpenAI

client = OpenAI(
    base_url="https://jenvu.com/api/public/v1",
    api_key=os.environ["JENVU_API_KEY"]
)
chat = client.chat.completions.create(
    model="gpt-5.5",
    messages=[{"role": "user", "content": "Explain gold liquidity"}]
)
print(chat.choices[0].message.content)` },
] as const;

function CodeExample() {
  const [tab, setTab] = React.useState("curl");
  const [copied, setCopied] = React.useState(false);
  const active = CODE_EXAMPLES.find((example) => example.id === tab) ?? CODE_EXAMPLES[0];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(active.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <Tabs value={tab} onValueChange={(value) => { setTab(value); setCopied(false); }} className="code-box vsc-studio relative min-w-0 overflow-hidden" data-testid="platform-code-example">
      <TabsList aria-label="Request languages" className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-none border-b border-border bg-transparent p-2">
        {CODE_EXAMPLES.map((example) => (
          <TabsTrigger key={example.id} value={example.id} className="gap-1.5 rounded-none px-2 py-2 text-[11px] data-[state=active]:bg-secondary data-[state=active]:shadow-none">
            <img src={example.logo} alt="" width={16} height={16} loading="lazy" className={`size-4 shrink-0 object-contain ${example.mono ? "dark:invert" : ""}`} />
            {example.label}
          </TabsTrigger>
        ))}
      </TabsList>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <span className="font-code text-xs text-muted-foreground">{active.file}</span>
        <button type="button" onClick={copy} className="code-box-copy inline-flex items-center gap-1.5 text-xs" aria-label="Copy code">
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {CODE_EXAMPLES.map((example) => (
        <TabsContent key={example.id} value={example.id} className="mt-0">
          <pre className="h-[340px] overflow-auto px-4 pb-5 font-code text-[12px] leading-6"><code>{highlight(example.code)}</code></pre>
        </TabsContent>
      ))}
    </Tabs>
  );
}

function PlatformPage() {
  const { user } = useAuthUser();
  return (
    <SitePage>
      <WaveHero
        actions={
          <>
            <InternalActionLink to={user ? "/dashboard/api" : "/auth"} variant="primary">{user ? "Get API access" : "Sign in"}</InternalActionLink>
            <InternalActionLink to="/docs" showArrow={false}>Read the docs</InternalActionLink>
          </>
        }
        artwork={<FieldWave />}
        description="Access supported AI models with one Jenvu API key for trading scripts, bot code, chart research, images and documents in software."
        label="Jenvu API Platform"
        title={["Build leading AI products", "on Jenvu’s platform."]}
      >
        <ul aria-label="API capabilities" className="relative mt-24 grid grid-cols-2 gap-y-3 bg-card px-2 py-2.5 sm:flex sm:flex-wrap sm:gap-y-2">
          {capabilities.map((capability) => {
            const Icon = capability.icon;
            return (
              <li className="flex items-center gap-2 px-3 text-sm font-medium sm:border-l sm:first:border-l-0 sm:first:pl-1" data-testid="api-capability" key={capability.label}>
                <span className="inline-flex size-4 shrink-0 items-center justify-center bg-secondary text-secondary-foreground"><Icon aria-hidden="true" className="size-2.5" strokeWidth={1.6} /></span>
                {capability.label}
              </li>
            );
          })}
        </ul>
      </WaveHero>

      <Reveal>
        <section className="mx-auto mt-24 max-w-[1232px] px-6 sm:mt-32" aria-labelledby="api-models-title">
          <SectionLabel icon={<Globe2 className="size-2.5" />}>Supported models</SectionLabel>
          <div className="mt-2 flex items-center justify-between gap-5">
            <h2 className="text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="api-models-title">Choose the model for the task.</h2>
            <InternalActionLink className="hidden sm:inline-flex" to="/models" variant="outline">View all models</InternalActionLink>
          </div>
          <div className={`relative mt-5 grid border-l border-t bg-card sm:grid-cols-2 lg:grid-cols-4 ${NOTCH}`}>
            {featuredModels.map((model) => (
              <article className="group relative flex min-h-[260px] flex-col border-b border-r p-6 transition-colors duration-300 hover:bg-secondary/45" key={model.id}>
                <span className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100" />
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-4 items-center justify-center bg-primary text-primary-foreground"><Cpu className="size-3" /></span>
                  <span className="border-l pl-3 text-sm capitalize text-muted-foreground">{model.provider}</span>
                </div>
                <h3 className="mt-5 text-lg font-medium tracking-[-0.025em]">{model.name}</h3>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">{model.description}</p>
                <p className="mt-4 font-code text-[11px] leading-5 text-muted-foreground">Model ID: {model.id}</p>
                <InternalActionLink className="mt-auto self-start" to="/models">Explore model</InternalActionLink>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto mt-24 max-w-[1232px] px-6 sm:mt-32" aria-labelledby="request-title">
          <SectionLabel icon={<Code2 className="size-2.5" />}>Your first request</SectionLabel>
          <div className="mt-4 grid border lg:grid-cols-2">
            <div className="p-7 lg:pr-12">
              <h2 className="max-w-lg text-[30px] font-normal leading-tight tracking-[-0.045em]" id="request-title">One familiar endpoint. Your own software.</h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">Use the OpenAI-compatible request format, choose a public Jenvu model ID and keep the API key in your environment. Responses can stream as the model writes.</p>
              <div className="mt-7"><CheckList items={["OpenAI-compatible chat completions", "Real public model IDs", "Streaming responses", "No full-app hosting or workflow builder"]} /></div>
              <div className="mt-7 flex flex-wrap gap-3"><InternalActionLink to="/docs" variant="primary">Open API docs</InternalActionLink><InternalActionLink to={user ? "/dashboard/api" : "/auth"}>{user ? "Manage keys" : "Sign in"}</InternalActionLink></div>
            </div>
            <div className="min-w-0 border-t p-4 sm:p-7 lg:border-l lg:border-t-0 lg:pl-12"><CodeExample /></div>
          </div>
          <div className="grid grid-cols-3 border-x border-b">
            {[
              [`$${PRICE_PER_MILLION.toFixed(2)}`, "Per 1M input or output tokens"],
              [String(DISPLAY_MODEL_CATALOG.length), "Models available on Jenvu"],
              ["1", "Key for your chosen models"],
            ].map(([value, label]) => (
              <div className="border-r p-4 last:border-r-0 sm:p-6" key={label}><p className="text-2xl font-medium tracking-[-0.04em]">{value}</p><p className="mt-2 text-sm text-muted-foreground">{label}</p></div>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto mt-24 max-w-[1232px] px-6 sm:mt-32" aria-labelledby="controls-title">
          <SectionLabel icon={<ShieldCheck className="size-2.5" />}>Controls &amp; visibility</SectionLabel>
          <h2 className="mt-2 text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="controls-title">Run your integration with clear limits.</h2>
          <p className="mt-4 max-w-[690px] text-base leading-7 text-muted-foreground">Create keys, choose their model access and follow usage from the same Jenvu account you use for the rest of your workspace.</p>
          <div className="mt-6 grid border md:grid-cols-3">
            {controls.map((column) => {
              const Icon = column.icon;
              return (
                <article className="border-b p-6 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0" key={column.title}>
                  <Icon aria-hidden="true" className="size-5" strokeWidth={1.4} />
                  <h3 className="mb-5 mt-4 text-xl font-medium tracking-[-0.025em]">{column.title}</h3>
                  <CheckList items={column.items} />
                </article>
              );
            })}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto mt-24 max-w-[1232px] px-6 sm:mt-32" aria-labelledby="api-use-cases-title">
          <SectionLabel icon={<Waypoints className="size-2.5" />}>Use cases</SectionLabel>
          <h2 className="mt-2 text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="api-use-cases-title">From trading research to production code.</h2>
          <div className={`relative mt-5 grid gap-px border bg-border sm:grid-cols-2 lg:grid-cols-4 ${NOTCH}`}>
            {useCases.map((useCase, index) => (
              <article className="group relative flex min-h-[240px] flex-col overflow-hidden bg-card p-6 transition-colors duration-300 hover:bg-secondary/60" data-testid="api-use-case" key={useCase.title}>
                {index === 0 ? <TunnelArtwork /> : null}
                {index === 1 ? <LoopArtwork /> : null}
                {index === 2 ? <BiosecurityArtwork /> : null}
                <div className="relative z-10 flex flex-1 flex-col items-start">
                  <useCase.icon className="mb-4 size-5" strokeWidth={1.4} />
                  <h3 className="text-[15px] font-medium tracking-[-0.02em]">{useCase.title}</h3>
                  <p className="mt-4 max-w-[250px] text-sm leading-6 text-muted-foreground">{useCase.description}</p>
                  <InternalActionLink className="mt-auto" to={useCase.to}>Learn more</InternalActionLink>
                </div>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto my-24 max-w-[1232px] px-6 sm:my-32" aria-labelledby="api-started-title">
          <div className={`relative border bg-card ${NOTCH}`}>
            <FunnelArtwork />
            <div className="relative z-10 p-6 sm:p-8">
              <SectionLabel icon={<Code2 className="size-2.5" />}>Get started</SectionLabel>
              <h2 className="mt-3 max-w-2xl text-[28px] font-normal leading-tight tracking-[-0.045em]" id="api-started-title">Choose how to build with Jenvu.</h2>
              <div className="mt-8 grid md:grid-cols-2">
                <article className="border-b border-r p-6">
                  <h3 className="text-xl font-medium">Build on your own</h3>
                  <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">Start with the documentation, create a key and follow your usage in the dashboard page to see limits.</p>
                  <div className="mt-6"><CheckList items={["Flat token pricing", "Revocable API keys", "OpenAI-compatible requests"]} /></div>
                  <InternalActionLink className="mt-6" to={user ? "/dashboard/api" : "/auth"} variant="primary">{user ? "Get API access" : "Sign in"}</InternalActionLink>
                </article>
                <article className="border-b border-r p-6">
                  <h3 className="text-xl font-medium">Get extra support</h3>
                  <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">Talk to the team about setup, higher volumes, billing and your integration requirements.</p>
                  <div className="mt-6"><CheckList items={["Setup guidance", "Usage and billing support", "Custom requirements review"]} /></div>
                  <InternalActionLink className="mt-6" to="/contact">Contact sales</InternalActionLink>
                </article>
              </div>
            </div>
          </div>
        </section>
      </Reveal>
    </SitePage>
  );
}
