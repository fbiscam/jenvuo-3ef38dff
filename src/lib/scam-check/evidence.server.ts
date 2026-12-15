import { cleanSources, evidenceQueries, publicSubject, type WebEvidence } from "./evidence";
const GATEWAY_URL = "https://connector-gateway.lovable.dev/firecrawl/v2/search";
export async function lookupEvidence(kind: string, value: string, requested: boolean): Promise<WebEvidence> {
  const checkedAt = new Date().toISOString();
  if (!requested) return { status: "not-requested", sources: [], checkedAt };
  const subject = publicSubject(kind, value);
  if (!subject) return { status: "unavailable", sources: [], checkedAt, note: "Public research needs a company name or public website domain. Private addresses and signed links are not searched." };
  const key = process.env["FIRECRAWL_API_KEY"];
  const lovable = process.env["LOVABLE_API_KEY"];
  if (!key || !lovable) return { status: "unavailable", sources: [], checkedAt, note: "Live web research is not configured. No online verification was completed." };
  try {
    const groups = await Promise.all(evidenceQueries(subject).map(async query => {
      const response = await fetch(GATEWAY_URL, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": key }, body: JSON.stringify({ query, limit: 4, scrapeOptions: { formats: ["markdown"] } }) });
      if (!response.ok) { const body = await response.text(); console.error(`[scam-research] ${response.status}: ${body.slice(0, 600)}`); throw new Error(`Public research unavailable (${response.status}).`); }
      const result = await response.json() as { success?: boolean; error?: string; data?: { web?: unknown[] } | unknown[] };
      if (result.success === false) { console.error("[scam-research]", result.error); throw new Error("Public research unavailable."); }
      return Array.isArray(result.data) ? result.data : result.data?.web ?? [];
    }));
    const sources = cleanSources(groups.flat());
    return { status: sources.length ? "found" : "no-results", sources, checkedAt, ...(!sources.length ? { note: "No usable public sources found. This does not establish safety or regulation." } : {}) };
  } catch (error) {
    return { status: "unavailable", sources: [], checkedAt, note: error instanceof Error ? `${error.message} Online claims could not be verified.` : "Live web research failed. Online claims could not be verified." };
  }
}
