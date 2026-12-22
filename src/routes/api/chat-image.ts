// Chat page image generation. Signed-in users with API access only; the
// gateway's SSE stream is forwarded as-is so the page can show live previews.
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { DEFAULT_IMAGE_MODEL } from "@/lib/chat-image-options";

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function userIdFrom(request: Request): Promise<string | null> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!token || !url || !key) return null;
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.getUser(token);
  return error || !data.user ? null : data.user.id;
}

export const Route = createFileRoute("/api/chat-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const userId = await userIdFrom(request);
        if (!userId) return json({ error: { message: "Please sign in again to create images." } }, 401);

        const body = (await request.json().catch(() => ({}))) as { prompt?: unknown; stream?: unknown };
        const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, 4000) : "";
        if (!prompt) return json({ error: { message: "Describe the image you want." } }, 400);

        const { getExtensionEntitlement } = await import("@/lib/extension-billing.server");
        const entitlement = await getExtensionEntitlement(userId);
        if (!entitlement.allowed) {
          return json({ error: { message: String(entitlement.error || "Your plan doesn't include AI images.") } }, 403);
        }

        // Images previously forwarded an unmetered stream. Never spend upstream credit
        // before actual media usage can be safely settled against the user's wallet.
        return json({ model: DEFAULT_IMAGE_MODEL, error: { message: "Image generation is temporarily unavailable while actual-token billing is connected. Text chat remains available." } }, 503);
      },
    },
  },
});
