export function cleanProfileName(name: unknown): string {
  return typeof name === 'string' ? name.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu, '').trim().slice(0, 40).trim() : '';
}

export function privatePartnerScope(uid: string, pairId?: string, peer?: string, preview = false): string {
  return !preview && uid && pairId && peer && peer !== uid ? JSON.stringify([uid, pairId, peer]) : '';
}
export function chatDisplayName(nickname: unknown, profileName: unknown, fallback: string): string {
  return cleanProfileName(nickname) || cleanProfileName(profileName) || fallback;
}

export function profileLabel(uid: string, viewer: string, names: Readonly<Record<string, string>>, nickname: unknown, fallback: string): string {
  return chatDisplayName(uid === viewer ? undefined : nickname, Object.hasOwn(names, uid) ? names[uid] : undefined, fallback);
}
