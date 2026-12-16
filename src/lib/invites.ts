/** Keep client-side invite validation aligned with the Firebase callable. */
export function normalizeInviteCode(input: string): string {
  return input.replace(/[\s-]/g, '').toUpperCase();
}

export function isValidInviteCode(input: string): boolean {
  return /^[A-F0-9]{12}$/.test(normalizeInviteCode(input));
}

export function formatInviteCode(input: string): string {
  const code = normalizeInviteCode(input);
  return isValidInviteCode(code) ? `${code.slice(0, 6)} ${code.slice(6)}` : code;
}

export function inviteExpired(expiresAt: string, now = Date.now()): boolean {
  const timestamp = Date.parse(expiresAt);
  return !Number.isFinite(timestamp) || timestamp <= now;
}

export type PairInvite = { code: string; expires_at: string };

/** Only a confirmed pending owner has a code to share. Keep expired invites
 * here so the screen can explain why a replacement is required. */
export function recoverPendingInvite(
  uid: string,
  code: string,
  pair: { status?: unknown; members?: unknown; expiresAtMillis?: unknown } | undefined,
): PairInvite | undefined {
  if (!uid || !/^[A-F0-9]{12}$/.test(code) || pair?.status !== 'pending'
    || !Array.isArray(pair.members) || pair.members.length !== 1 || pair.members[0] !== uid) return;
  if (typeof pair.expiresAtMillis !== 'number' || !Number.isFinite(pair.expiresAtMillis)) return;
  const expiry = new Date(pair.expiresAtMillis);
  if (!Number.isFinite(expiry.getTime())) return;
  return { code, expires_at: expiry.toISOString() };
}
