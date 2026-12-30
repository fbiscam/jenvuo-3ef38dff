import { isLocalBotVersion } from "@/lib/bot-engine-version";
import { botWirePlan } from "@/lib/funded-tiers";
import { createFileRoute } from "@tanstack/react-router";
import { checkBotByIp } from "@/lib/mt5-ip-license.server";
import { cleanBotTarget } from "@/lib/mt5-licenses";

// Always HTTP 200: the MT5 bot reads the JSON body only.
// The bot sends the IP the user registered on the website plus its MT5 account; the server checks it is the same IP.
const ok = (body: unknown) => Response.json(body, { status: 200, headers: { "Cache-Control": "no-store" } });

export const Route = createFileRoute("/api/public/licenses/validate")({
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
          const { r, lic } = await checkBotByIp(body, request.headers);
          if (!r.valid) return ok(r);
          const { bind: _b, ...out } = r;
          if (isLocalBotVersion(body?.ea_version)) {
            return ok({ ...out, daily_target_pct: cleanBotTarget(r.plan, 0).pct });
          }
          if (body?.ea_version === "8.08") {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { botControlsFor } = await import("@/lib/bot-controls.server");
            return ok({ ...out, plan: botWirePlan(r.plan), ...await botControlsFor(supabaseAdmin, lic.id, r.plan, String(body?.symbol ?? "").slice(0,20)) });
          }
          return ok(out);
        } catch {
          return ok({ valid: false, reason: "server_error" });
        }
      },
    },
  },
});
