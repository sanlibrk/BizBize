// Foreground only. A single account heartbeat means closing one device cannot mark another offline.
export const PRESENCE_HEARTBEAT_MS = 120_000;
export const PRESENCE_MIN_WRITE_MS = 115_000;
export const PRESENCE_LEASE_MS = 165_000;

export type PresencePrefs = { online_enabled: boolean; last_seen_enabled: boolean };
export type PresenceData = PresencePrefs & { signalMs: number | null };
export const PRESENCE_OFF = { online_enabled: false, last_seen_enabled: false } as const;

export function presenceLabel(value: PresenceData | undefined, now: number) {
  if (!value || value.signalMs === null || !Number.isFinite(value.signalMs) ||
      value.signalMs <= 0 || value.signalMs > now + 15_000) return null;
  if (value.online_enabled && now - value.signalMs < PRESENCE_LEASE_MS) return { kind: 'online' } as const;
  if (value.last_seen_enabled) return { kind: 'lastSeen', at: value.signalMs } as const;
  return null;
}

export const TYPING_EXPIRY_MS = 7_000;
export const TYPING_SEND_MS = 5_000;
export const TYPING_IDLE_MS = 2_000;
export function typingActive(stamp: number | null, now: number) {
  return stamp !== null && stamp > 0 && stamp <= now + 2_000 && now - stamp < TYPING_EXPIRY_MS;
}
