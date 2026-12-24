// Client-callable welcome email. Authenticated users can only trigger a send
// to their own account address.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const sendWelcomeEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { fullName?: string; siteUrl?: string }) => ({
    fullName: String(d?.fullName ?? "").slice(0, 120),
    siteUrl: String(d?.siteUrl ?? "https://jenvu.com").slice(0, 200),
  }))
  .handler(async ({ context, data }): Promise<{ ok: boolean }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const { logEmailSend } = await import("@/lib/email/managed.server");

    const { verifiedAccountEmail } = await import("@/lib/two-factor.server");
    const { safeSiteOrigin } = await import("@/lib/site-origin");
    // Only a confirmed address is emailed; an unproven one may belong to someone else.
    const to = await verifiedAccountEmail(context.userId);
    if (!to) return { ok: false };
    const siteUrl = safeSiteOrigin(data.siteUrl);

    try {
      const result = await sendTemplateEmail("welcome", to, {
        templateData: { fullName: data.fullName, siteUrl },
        idempotencyKey: `welcome-${to}`,
      });
      await logEmailSend(supabaseAdmin, {
        templateName: "welcome",
        recipientEmail: to,
        status: result.sent ? "sent" : "suppressed",
      });
      return { ok: result.sent };
    } catch (error) {
      await logEmailSend(supabaseAdmin, {
        templateName: "welcome",
        recipientEmail: to,
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "send_failed",
      });
      return { ok: false };
    }
  });
