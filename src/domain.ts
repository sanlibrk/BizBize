import { intlLocale, translate, type Language } from './i18n/translate';
import type { Coordinate, LiveLocation, Memory } from './types';

export const STALE_AFTER_MS = 2 * 60 * 1000;
export function locationState(location: LiveLocation | undefined, now = Date.now()) {
  if (!location?.sharing) return 'off' as const;
  const age = now - Date.parse(location.captured_at);
  if (!Number.isFinite(age) || age < -30000 || age > STALE_AFTER_MS) return 'stale' as const;
  return 'recent' as const;
}
export function relativeTime(iso: string, now = Date.now(), language: Language = 'tr') {
  const seconds = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
  if (!Number.isFinite(seconds)) return translate(language, 'Zaman bilinmiyor');
  if (seconds < 60) return translate(language, 'Az önce');
  if (seconds < 3600) return translate(language, '{0} dk önce', Math.floor(seconds / 60));
  if (seconds < 86400) return translate(language, '{0} sa önce', Math.floor(seconds / 3600));
  const days = Math.floor(seconds / 86400);
  return translate(language, days === 1 ? '1 gün önce' : '{0} gün önce', days);
}
export function dateLabel(date: string, language: Language = 'tr') {
  return new Date(date.slice(0, 10) + 'T12:00:00').toLocaleDateString(intlLocale(language), { day: 'numeric', month: 'long', year: 'numeric' });
}
export function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function validateDraft(draft: { note: string; place: string; happened_on: string; uri: string } & Coordinate) {
  if (!draft.uri) return 'Bir fotoğraf seç.';
  if (!draft.note.trim() || draft.note.trim().length > 500) return '1–500 karakterlik bir not ekle.';
  if (!draft.place.trim() || draft.place.length > 120) return 'Bir yer adı ekle (en fazla 120 karakter).';
  const parsedDate = new Date(draft.happened_on + 'T12:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.happened_on) || !Number.isFinite(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== draft.happened_on) return 'Tarihi YYYY-AA-GG biçiminde gir.';
  if (!Number.isFinite(draft.latitude) || draft.latitude < -90 || draft.latitude > 90 ||
      !Number.isFinite(draft.longitude) || draft.longitude < -180 || draft.longitude > 180) return 'Haritadan geçerli bir yer seç.';
  return null;
}
export type MemoryCluster = Coordinate & { id: string; memories: Memory[] };
// Screen-sized geographical cells; points become photo markers as the map zooms in.
export function clusterMemories(memories: Memory[], latitudeDelta: number): MemoryCluster[] {
  if (latitudeDelta < 0.035) return memories.map(m => ({ id: m.id, latitude: m.latitude, longitude: m.longitude, memories: [m] }));
  const cell = Math.max(latitudeDelta / 5, 0.004);
  const cells = new Map<string, Memory[]>();
  for (const memory of memories) {
    const key = `${Math.floor(memory.latitude / cell)}:${Math.floor(memory.longitude / cell)}`;
    cells.set(key, [...(cells.get(key) ?? []), memory]);
  }
  return [...cells].map(([id, group]) => ({ id,
    latitude: group.reduce((s, m) => s + m.latitude, 0) / group.length,
    longitude: group.reduce((s, m) => s + m.longitude, 0) / group.length, memories: group }));
}
