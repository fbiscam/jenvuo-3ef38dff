/** Parallel speculative pages are reconciled against actual oldest timestamps.
 * Sparse exchange history must never skip candles or change the old cursor rule.
 * All promises belong to this invocation, never to a shared server cache. */
export async function backwardHistoryPages<T>(options: {
  first: T[];
  limit: number;
  step: number;
  oldest: (row: T) => number;
  nextEnd: (oldest: number) => number;
  load: (end: number, count: number) => Promise<T[]>;
}): Promise<T[]> {
  const { first, limit, step, oldest, nextEnd, load } = options;
  if (!first.length || first.length >= limit) return first;
  const firstRow = first[0];
  if (!firstRow || !Number.isFinite(oldest(firstRow))) return first;
  const seed = nextEnd(oldest(firstRow));
  // Binance endTime is exclusive by 1ms, Gate advances by one full interval.
  // Derive the next cursor instead of assuming both APIs use the same stride.
  const stride = seed - nextEnd(Math.floor(seed / step) * step - 999 * step);
  const count = Math.min(3, Math.ceil((limit - first.length) / 1000));
  const pages = await Promise.all(Array.from({ length: count }, async (_, index) => {
    const end = seed - index * stride;
    const size = Math.min(1000, limit - first.length - index * 1000);
    return { end, size, rows: await load(end, size).catch(() => [] as T[]) };
  }));
  let rows = first;
  for (const page of pages) {
    const head = rows[0];
    if (!head || rows.length >= limit) break;
    const end = nextEnd(oldest(head));
    if (!Number.isFinite(end)) break;
    const size = Math.min(1000, limit - rows.length);
    const older = end === page.end && size === page.size
      ? page.rows : await load(end, size).catch(() => [] as T[]);
    if (!older.length) break;
    rows = [...older, ...rows];
  }
  return rows;
}