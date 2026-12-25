import { z } from "zod";

// Browser reports are untrusted evidence, not authoritative incidents.
export const clientErrorInput = z.object({
  message: z.string().min(1).max(4000),
  stack: z.string().max(10000).nullish(),
  route: z.string().max(300).nullish(),
  mechanism: z.string().max(60).nullish(),
  severity: z.enum(["error", "warning", "info"]).optional(),
  source: z.enum(["client", "server", "cron"]).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export function clientErrorRecord(data: z.infer<typeof clientErrorInput>, reportId: string, userAgent: string | null) {
  return {
    fingerprint: `client-report:${reportId}`,
    message: data.message, stack: data.stack ?? null, route: data.route ?? null,
    mechanism: data.mechanism ?? null, source: "client", severity: data.severity ?? "error",
    user_agent: userAgent?.slice(0, 1000) ?? null,
    metadata: { untrusted_client_report: true },
  };
}