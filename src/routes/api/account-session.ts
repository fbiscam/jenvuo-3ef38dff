import { createFileRoute } from "@tanstack/react-router";

/** Caller-only sign-in status; no identity or other device data is returned. */
export const Route = createFileRoute("/api/account-session")({
  server: { handlers: { GET: async () => {
    const { accountSessionAllowed } = await import("@/lib/account-sessions.server");
    const allowed = await accountSessionAllowed();
    return Response.json({ allowed }, { status: allowed === null ? 401 : 200, headers: { "cache-control": "private, no-store" } });
  } } },
});
