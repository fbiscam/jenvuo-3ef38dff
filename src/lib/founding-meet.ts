import { z } from "zod";

export const MeetWhatsAppInput = z.object({
  number: z.string().trim().transform(value => value.replace(/[\s()-]/g, ""))
    .pipe(z.string().regex(/^\+[1-9]\d{6,14}$/, "Use a country code, for example +923001234567.")),
});

export function meetSubmissionBlock(row: { meet_required: boolean; id_reviewed_at: string | null; document_status: string; status: string }) {
  if (!row.meet_required || row.document_status === "verified") return "This account does not need a Meet verification.";
  if (row.status !== "approved" || row.document_status !== "pending" || !row.id_reviewed_at) return "Wait for the team to approve your ID review first.";
  return null;
}

/** The Ops Console has no manual Fund step: only a confirmed Meet moves an application to active. */
export function manualActivationBlock(priorStatus: string, nextStatus: string | undefined) {
  if (nextStatus === "active" && priorStatus !== "active") {
    return "The plan and API credit start automatically when the Meet is confirmed in WhatsApp / Meet Verification.";
  }
  return null;
}
