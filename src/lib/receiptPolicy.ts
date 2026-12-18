import type { Message } from '../types';

export type RowBounds = { y: number; height: number };
export type Viewport = { y: number; height: number };
export type Receipt = { enabled: boolean; messageId: string | null; createdAt: string | null; history?: readonly string[] };
export const RECEIPTS_OFF: Receipt = { enabled: false, messageId: null, createdAt: null };
export const READ_HISTORY_LIMIT = 120;
export const READ_DWELL_MS = 650;
export const READ_THROTTLE_MS = 2_500;

export function chooseVisibleIncoming(messages: readonly Message[], viewer: string,
  viewport: Viewport | undefined, bounds: ReadonlyMap<string, RowBounds>, eligible: (message: Message) => boolean = () => true) {
  if (!viewport || !Number.isFinite(viewport.y) || viewport.height < 40) return undefined;
  const top = Math.max(0, viewport.y), bottom = top + viewport.height;
  for (let i = messages.length - 1; i >= 0; i--) {
    const record = messages[i];
    if (record.author_id === viewer || record.kind !== 'text' || record.deleted_at || record.view_once || !eligible(record)) continue;
    const row = bounds.get(record.id);
    if (!row || row.height <= 0 || row.y >= bottom || row.y + row.height <= top) continue;
    // The row's leading edge and most of a short bubble must be visible.
    if (row.y >= top && (bottom - row.y >= Math.min(row.height * 0.7, 64))) return record;
  }
  return undefined;
}
