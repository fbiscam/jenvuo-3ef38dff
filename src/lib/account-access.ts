export const PLAN_REQUIRED_MESSAGE = "An active Terminal plan is required to use Terminal, Chat, Images and the API. Choose a plan or complete your Founding verification.";

export const PLAN_EXPIRED_MESSAGE = "Your plan has ended. Renew your subscription to use Terminal, Chat, Images and the API.";

export type SubscriptionAccessRow = {
  plan_id?: string | null; status?: string | null; is_trial?: boolean | null;
  current_period_end?: string | null; trial_ends_at?: string | null;
  lapsed_plan_id?: string | null; lapsed_at?: string | null;
};
export type AccountAccess = { expired: boolean; endsAt: string | null; planActive: boolean; isAdmin?: boolean };

/** Only a server-verified admin role bypasses the product subscription gate. */
export function hasProductAccess(access: AccountAccess): boolean {
  return access.isAdmin === true || access.planActive;
}

/** Expiry revokes product access, not stored data or a new Free account. */
export function accountAccessFor(sub: SubscriptionAccessRow | null, now = Date.now()): AccountAccess {
  const paid = !!sub?.plan_id && sub.plan_id !== "free";
  const endsAt = paid ? (sub?.is_trial ? sub.trial_ends_at : sub?.current_period_end) ?? null : null;
  const end = Date.parse(endsAt ?? "");
  const live = paid && ["active", "trialing"].includes(sub?.status ?? "") && Number.isFinite(end) && end > now;
  const endedLegacyTrial = sub?.plan_id === "free" && sub.status === "cancelled" && !!sub.current_period_end && Date.parse(sub.current_period_end) <= now;
  const expired = !live && (endedLegacyTrial || ((paid && Number.isFinite(end) && end <= now) || (!!sub?.lapsed_plan_id && sub.lapsed_plan_id !== "free" && !!sub.lapsed_at)));
  return { expired, endsAt, planActive: live };
}

const OPEN_PATHS = ["settings", "profile", "security", "personal-intelligence", "task-settings", "browser", "public-links", "billing", "pay", "payment", "documents", "assistant-help", "jx-bot", "bot-usage"];
export function isExpiryOpenPath(path: string): boolean {
  return OPEN_PATHS.some(p => path === `/dashboard/${p}` || path.startsWith(`/dashboard/${p}/`));
}