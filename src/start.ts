import { createStart, createMiddleware, createCsrfMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
// Project-specific attacher (refreshes expiring sessions) replaces the generated one.
import { attachFreshSupabaseAuth } from "@/lib/supabase-bearer";

const errorMiddleware = createMiddleware().server(async ({ request, next }) => {
  // /lovable/* routes (webhooks, cron callbacks, email queue) authenticate themselves
  // and must bypass app middleware.
  const url = new URL(request.url);
  if (url.pathname.startsWith("/lovable/")) {
    return next();
  }
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

const deviceSessionMiddleware = createMiddleware().server(async ({ request, next }) => {
  if (new URL(request.url).pathname === "/api/account-session" || !request.headers.get("authorization")?.startsWith("Bearer ") || new URL(request.url).pathname.startsWith("/lovable/")) return next();
  const { accountSessionAllowed } = await import("./lib/account-sessions.server");
  if (await accountSessionAllowed() === false) return new Response(JSON.stringify({ error: "SESSION_REPLACED", message: "This session was replaced by a newer sign-in. Sign in again." }), { status: 401, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  return next();
});

const csrfMiddleware = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });

export const startInstance = createStart(() => ({
  functionMiddleware: [attachFreshSupabaseAuth],
  requestMiddleware: [errorMiddleware, csrfMiddleware, deviceSessionMiddleware],
}));
