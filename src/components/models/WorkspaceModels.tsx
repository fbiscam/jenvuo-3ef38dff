import { useState } from "react";
import { WORKSPACE_MODEL_CATALOG, WORKSPACE_MODELS_VERIFIED_AT } from "@/lib/workspace-model-catalog";
import { ProviderLogo } from "./ProviderLogo";

/** Discovery includes media surfaces; they must not be advertised as chat-completion API IDs. */
export default function WorkspaceModels() {
  const [query, setQuery] = useState("");
  const models = WORKSPACE_MODEL_CATALOG.filter(m => `${m.name} ${m.id} ${m.surfaces.join(" ")}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <section aria-labelledby="workspace-models-title" className="space-y-4">
    <h2 id="workspace-models-title" className="text-[24px] font-medium tracking-tight">Current Lovable models</h2>
    <p className="text-sm leading-6 text-muted-foreground">{WORKSPACE_MODEL_CATALOG.length} active models verified {WORKSPACE_MODELS_VERIFIED_AT}. Text, images, video, audio and embeddings are listed by their supported surface. Current text models are included in the Jenvu API catalog above. Media pricing is $9.57 per million actual tokens. Non-token generation remains unavailable pending an approved conversion rule and delivery controls.</p>
    <input aria-label="Search current Lovable models" placeholder="Search names or capabilities" value={query} onChange={e => setQuery(e.target.value)} className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {models.map(m => <article key={m.id} className="rounded-lg border border-border bg-background p-4">
        <h3 className="flex items-center gap-2 text-sm font-medium">{(m.provider === "anthropic" || m.provider === "google" || m.provider === "openai") && <ProviderLogo provider={m.provider} size="sm" />}{m.provider === "typesafe" && <span aria-label="TypeSafe AI wordmark" className="text-[10px] font-medium">TypeSafe AI</span>}{m.name}</h3>
        <p className="mt-2 break-all text-xs text-muted-foreground">{m.id}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">{m.surfaces.map(s => <span key={s} className="rounded-full bg-gc-pill px-2 py-1 text-[11px] text-foreground">{s.replaceAll("-", " ")}</span>)}</div>
        {m.context > 0 && <p className="mt-3 text-xs text-muted-foreground">Context: {m.context.toLocaleString("en-US")} tokens</p>}
      </article>)}
    </div>
    {models.length === 0 && <p className="text-sm text-muted-foreground">No current models match your search.</p>}
  </section>;
}
