/** IP management is restored; compiled receiver release has a separate verification gate. */
export const BOT_RETIRED = false;
export function botDistributionAllowed(): boolean { return !BOT_RETIRED; }
