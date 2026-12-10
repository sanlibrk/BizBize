// No external handlers. The runtime injects an internal Cloudflare alarm storage.
const WINDOW_MS = 70_000;
const POLL_MS = 25_000;
const PAUSE_MS = 300_000;
const MAX_POLLS_PER_UTC_DAY = 3_500;
const MAX_EVENTS_PER_UTC_DAY = 250;
const PAGE = 2;
const STATE = 'pilot-budget';
const PATH = /^sparkPairs\/([A-F0-9]{12})\/messages\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

// Production is structurally excluded, even if production credentials are supplied.
export const isPilotProject = id => typeof id === 'string' && /^biz-bize-push-pilot-[a-z0-9]{4,10}$/.test(id);

export function createPilotAlarm({ storage, enabled, readPage, send, now = Date.now, onResult = () => {} }) {
  if (!storage || typeof enabled !== 'function' || typeof readPage !== 'function' ||
      typeof send !== 'function') throw new TypeError('Private pilot dependencies are required');
  let cursor = null, failures = 0, current;
  const arm = async () => {
    if (!enabled() || current) return;
    await storage.transaction(async tx => {
      // Cron watchdog never replaces a scheduled or currently active tick.
      if (await tx.getAlarm() === null) await tx.setAlarm(now() + 1_000);
    });
  };
  const reserve = async () => storage.transaction(async tx => {
    const startedAt = now();
    const day = new Date(startedAt).toISOString().slice(0,10);
    const stale = await tx.get(STATE);
    if (stale !== undefined && (!DAY.test(stale?.day) || stale.day > day ||
        !Number.isInteger(stale.polls) || stale.polls < 0 || !Number.isInteger(stale.rows) || stale.rows < 0)) return null;
    const state = stale?.day === day ? stale : {day, polls: 0, rows: 0};
    if (state.polls >= MAX_POLLS_PER_UTC_DAY || state.rows >= MAX_EVENTS_PER_UTC_DAY) return null;
    await tx.put(STATE, {...state, polls: state.polls + 1});
    return {day, startedAt, remaining: MAX_EVENTS_PER_UTC_DAY - state.rows};
  });
  const reserveRows = async ({day}, count) => storage.transaction(async tx => {
    const state = await tx.get(STATE);
    if (state?.day !== day || state.rows + count > MAX_EVENTS_PER_UTC_DAY) return false;
    await tx.put(STATE, {...state, rows: state.rows + count});
    return true;
  });
  const run = async () => {
    if (!enabled()) return;
    let delay = POLL_MS;
    try {
      const cap = await reserve();
      if (!cap) { delay = PAUSE_MS; return; }
      const limit = Math.min(PAGE, cap.remaining);
      const rows = await readPage({after: cursor, minTime: cap.startedAt - WINDOW_MS, limit});
      if (!Array.isArray(rows) || rows.length > limit) throw new Error('Unexpected pilot read');
      if (!await reserveRows(cap, rows.length)) return;
      const counts = {candidate: rows.length, accepted: 0, unconfirmed: 0};
      for (const row of rows) {
        if (!row?.cursor) continue;
        const m = PATH.exec(row.path ?? '');
        if (!m) { cursor = row.cursor; continue; }
        if (!enabled() || now() - cap.startedAt > 15_000) break;
        try {
          const status = await send({pairId: m[1], messageId: m[2]});
          if (status === 'accepted-by-transport') counts.accepted++;
          if (status === 'transport-unconfirmed') counts.unconfirmed++;
        } catch { counts.unconfirmed++; }
        cursor = row.cursor;
      }
      failures = 0;
      onResult(counts);
    } catch {
      delay = Math.min(PAUSE_MS, POLL_MS * 2 ** Math.min(++failures, 4));
    } finally {
      if (enabled()) await storage.setAlarm(now() + delay);
    }
  };
  return { arm, alarm: () => {
    if (!current) current = run().finally(() => {current = undefined;});
    return current;
  }};
}
