import { createFileRoute } from "@tanstack/react-router";
import { checkBotByIp } from "@/lib/mt5-ip-license.server";
import { BOT_SIGNAL_KEY, botSignalResponse, type BotSignalSnapshot } from "@/lib/terminal-bot-signal";

// Always HTTP 200: the MT5 copier reads the JSON body only.
// Same proof as validate/report: the IP registered on the website must equal the caller IP.
const ok = (body: unknown) => Response.json(body, { status: 200, headers: { "Cache-Control": "no-store" } });

export const Route = createFileRoute("/api/public/licenses/signal")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          let body: any = null;
          try {
            body = JSON.parse((await request.text()).replace(/\0+$/, ""));
          } catch {
            return ok({ valid: false, reason: "malformed" });
          }
          const { r } = await checkBotByIp(body, request.headers);
          if (!r.valid) return ok(r);
          // Terminal trades are a paid feature: the Free bot tier never receives them.
          if (r.plan === "free") return ok({ valid: false, reason: "no_plan" });
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const row = await (supabaseAdmin as any).from("terminal_bot_signals").select("payload,updated_at").eq("key", BOT_SIGNAL_KEY).maybeSingle();
          if (row.error) return ok({ valid: false, reason: "server_error" });
          const updatedAt = row.data?.updated_at ? Date.parse(row.data.updated_at) : null;
          return ok(botSignalResponse(r.plan, (row.data?.payload ?? null) as BotSignalSnapshot | null, Number.isFinite(updatedAt) ? updatedAt : null, Date.now()));
        } catch {
          return ok({ valid: false, reason: "server_error" });
        }
      },
    },
  },
});
