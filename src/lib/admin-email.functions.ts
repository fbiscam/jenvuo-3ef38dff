import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminEmailInput, type EmailBox } from "./admin-email";

export type SentEmail = {
  id: string;
  from_box: EmailBox;
  to_email: string;
  subject: string;
  body: string;
  status: string;
  error: string | null;
  created_at: string;
};

async function assertAdmin(supabase: any, userId: string) {
  const { isAdminOrOpsUnlocked } = await import("@/lib/admin-guard.server");
  if (!(await isAdminOrOpsUnlocked(supabase, userId))) throw new Error("Forbidden: admin access required");
}

export const sendAdminEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => adminEmailInput.parse(d))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message: string }> => {
    await assertAdmin(context.supabase, context.userId);
    const { boxSender, ADMIN_EMAIL_HOURLY_LIMIT, ADMIN_EMAIL_LIMIT_MESSAGE } = await import("./admin-email");
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const sender = boxSender(data.box);
    const id = crypto.randomUUID();

    // The recipient must be someone Jenvu already knows; a reply must go to the
    // person who wrote that message. Checked here because the page is bypassable.
    const { adminRecipientAllowed, ADMIN_EMAIL_UNKNOWN_RECIPIENT_MESSAGE } = await import("./admin-email");
    let replyEmail: string | null | undefined;
    if (data.contactMessageId) {
      const { data: msg, error: msgError } = await supabaseAdmin
        .from("contact_messages").select("email").eq("id", data.contactMessageId).maybeSingle();
      if (msgError) {
        console.error("[admin-email] message lookup failed", msgError.code);
        return { ok: false, message: "The email could not be sent. Please try again." };
      }
      replyEmail = msg?.email ?? null;
    }
    const { data: known, error: knownError } = await supabaseAdmin.rpc("admin_email_recipient_known", { _email: data.to });
    if (knownError) {
      console.error("[admin-email] recipient check failed", knownError.code);
      return { ok: false, message: "The email could not be sent. Please try again." };
    }
    const allowed = replyEmail === undefined
      ? adminRecipientAllowed({ to: data.to, known: known === true })
      : adminRecipientAllowed({ to: data.to, known: known === true, replyEmail });
    if (!allowed) return { ok: false, message: ADMIN_EMAIL_UNKNOWN_RECIPIENT_MESSAGE };

    // Counts and records the attempt before anything is sent, one sender at a time.
    const { data: reserved, error: reserveError } = await supabaseAdmin.rpc("reserve_admin_email", {
      p_id: id,
      p_sender: context.userId,
      p_box: data.box,
      p_to: data.to,
      p_subject: data.subject,
      p_body: data.body,
      p_contact_message_id: (data.contactMessageId ?? null) as string,
      p_limit: ADMIN_EMAIL_HOURLY_LIMIT,
    });
    if (reserveError) {
      console.error("[admin-email] reserve failed", reserveError.code);
      return { ok: false, message: "The email could not be sent. Please try again." };
    }
    if (reserved !== true) return { ok: false, message: ADMIN_EMAIL_LIMIT_MESSAGE };

    let status = "sent";
    let error: string | null = null;
    try {
      const r = await sendTemplateEmail("admin-message", data.to, {
        templateData: { subject: data.subject, body: data.body, boxLabel: sender.label, replyAddress: sender.replyTo },
        idempotencyKey: `admin-message-${id}`,
        replyTo: sender.replyTo,
        from: sender.from,
      });
      if (!r.sent) {
        status = "blocked";
        error = "This person unsubscribed or their address bounced before, so the email was not sent.";
      }
    } catch (e: any) {
      status = "failed";
      error = e?.status === 429 ? "Too many emails right now — try again in a minute." : "The email could not be sent. Please try again.";
      console.error("[admin-email] send failed", e?.code, e?.status, e?.message);
    }

    await supabaseAdmin.from("admin_sent_emails").update({ status, error }).eq("id", id);

    if (status === "sent" && data.contactMessageId) {
      await supabaseAdmin.from("contact_messages").update({ status: "replied" }).eq("id", data.contactMessageId);
    }
    return { ok: status === "sent", message: status === "sent" ? `Sent to ${data.to}` : (error ?? "Not sent") };
  });

export const listSentEmails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SentEmail[]> => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("admin_sent_emails")
      .select("id,from_box,to_email,subject,body,status,error,created_at")
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) throw new Error(error.message);
    return (data ?? []) as SentEmail[];
  });
