// Private bounded worker; it does not listen for inbound requests.
const SECONDS = 1_000;
export const POLL_MS = 20 * SECONDS;
export const MAX_EVENTS_PER_DAY = 1_000;
export const PAGE_SIZE = 12;
export const MAX_RECONNECT_MS = 5 * 60 * SECONDS;
const WINDOW = 75 * SECONDS;

export function getSparkMessageEvent(refPath) {
  if (typeof refPath !== 'string') return null;
  const m = /^sparkPairs\/([A-F0-9]{12})\/messages\/([0-9a-f-]{36})$/i.exec(refPath);
  if (!m || !refPath.startsWith('sparkPairs/')) return null;
  return { pairId: m[1], messageId: m[2] };
}

export function createRelayLoop({ readPage, send, clock = Date.now }) {
  let cursor = null, day = '', attempted = 0, failureCount = 0;
  return async () => {
    const now = clock();
    const nextDay = new Date(now).toISOString().slice(0, 10);
    if (day !== nextDay) { day = nextDay; attempted = 0; }
    if (attempted >= MAX_EVENTS_PER_DAY) return MAX_RECONNECT_MS;
    try {
      const rows = await readPage({ after: cursor, minTime: now - WINDOW,
        limit: Math.min(PAGE_SIZE, MAX_EVENTS_PER_DAY - attempted) });
      attempted += rows.length;
      for (const row of rows) {
        // A malformed or ineligible row cannot leave the loop stuck on the same cursor.
        cursor = row.cursor;
        const event = getSparkMessageEvent(row.path);
        if (event) {
          try { await send(event); }
          catch { /* one-shot best effort: Firestore message delivery is independent */ }
        }
      }
      failureCount = 0;
      return POLL_MS;
    } catch {
      failureCount++;
      return Math.min(MAX_RECONNECT_MS, POLL_MS * 2 ** Math.min(7, failureCount));
    }
  };
}
