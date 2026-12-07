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
