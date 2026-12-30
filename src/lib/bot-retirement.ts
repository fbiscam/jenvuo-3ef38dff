/** Customer distribution is retired. Legacy telemetry stays online for deployed EAs. */
export const BOT_RETIRED = true;
export function botDistributionAllowed(): boolean { return !BOT_RETIRED; }

/** IP management returns before the separate M30 compiled customer release. */
export function botRegistrationAllowed(): boolean { return true; }
