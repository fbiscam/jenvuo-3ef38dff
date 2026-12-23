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

        const body = (await request.json().catch(() => ({}))) as { prompt?: unknown; stream?: unknown; images?: unknown };
        const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, 4000) : "";
        if (!prompt) return json({ error: { message: "Describe the image you want." } }, 400);

        try {
          const { createMeteredImage } = await import("@/lib/image-gateway.server");
          const { sanitizePlaygroundImages } = await import("@/lib/playground");
          const result = await createMeteredImage(userId, prompt, sanitizePlaygroundImages(body.images));
          if (!result.ok) return json({ error: { message: result.error } }, result.status);
          const data = { type: "image_generation.completed", b64_json: result.image, model: DEFAULT_IMAGE_MODEL, usage: result.usage, cost: result.cost };
          return new Response(`event: image_generation.completed\ndata: ${JSON.stringify(data)}\n\n`, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Image generation failed", error instanceof Error ? error.name : "unknown");
          return json({ error: { message: "Image generation could not finish. Your prompt and credit reservation are kept for reconciliation; do not submit another request." } }, 502);
        }
      },
    },
  },
});
