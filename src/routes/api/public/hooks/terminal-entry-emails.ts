import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/hooks/terminal-entry-emails")({
  server: { handlers: { POST: async ({ request }) => {
    const denied = await authenticateCronRequest(request);
    if (denied) return denied;
    const { keepAlive } = await import("@/lib/keep-alive.server");
    const { processTerminalEntryEmails } = await import("@/lib/terminal-entry-email.server");
    void keepAlive(processTerminalEntryEmails());
    return Response.json({ accepted: true }, { status: 202 });
  } } },
});