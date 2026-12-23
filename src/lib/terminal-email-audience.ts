import { accountAccessFor } from './account-access';
export const TERMINAL_EMAILS_STARTED_AT = '2026-12-23T08:45:00.000Z';
export function terminalEmailAudience(subscription: Parameters<typeof accountAccessFor>[0], preference: { enabled: boolean; enabled_at: string | null } | null, now: number) {
  const access = accountAccessFor(subscription, now);
  return access.planActive && !access.expired && preference?.enabled !== false;
}
