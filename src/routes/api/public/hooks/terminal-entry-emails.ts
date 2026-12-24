import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/hooks/terminal-entry-emails")({
  server: { handlers: { POST: async ({ request }) => {
    const denied = await authenticateCronRequest(request);
    if (denied) return denied;
    const { processTerminalEntryEmails } = await import("@/lib/terminal-entry-email.server");
    try {
      await processTerminalEntryEmails();
      return Response.json({ completed: true });
    } catch (error) {
      console.error("[terminal-emails] Scan failed", error);
      return Response.json({ completed: false }, { status: 500 });
    }
  } } },
});