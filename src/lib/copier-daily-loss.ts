/** Owner rule: $120 / $2,500 fixed UTC day-start capital, including floating P/L. */
export const COPIER_DAILY_LOSS_RATE = 120 / 2500;
export function copierDailyLoss(start: number, equity: number, locked = false) {
  const ready = Number.isFinite(start) && start > 0 && Number.isFinite(equity);
  const limit = ready ? Math.round(start * COPIER_DAILY_LOSS_RATE * 100) / 100 : 0;
  const floor = ready ? start - limit : 0;
  return { ready, limit, floor, locked: locked || (ready && equity <= floor), remaining: ready && !locked ? Math.max(0, equity - floor) : 0 };
}