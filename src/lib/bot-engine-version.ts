/** Local strategy versions sync license entitlements, never legacy remote commands. */
export function isLocalBotVersion(version: unknown): boolean {
  return version === '8.09' || version === '8.10' || version === 'm30-1.00';
}
