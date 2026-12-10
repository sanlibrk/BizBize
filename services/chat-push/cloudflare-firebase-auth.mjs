import { pushScope } from './push-scope.mjs';

const ENDPOINT = 'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword';
const KEY = /^AIza[A-Za-z0-9_-]{35}$/;
const UID = /^[A-Za-z0-9_-]{10,128}$/;

function validateIdToken(token, projectId, uid, now) {
  try {
    if (typeof token !== 'string' || token.length > 8192) return null;
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some(p => !/^[A-Za-z0-9_-]+$/.test(p))) return null;
    const claims = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    const expiry = Number(claims.exp) * 1000;
    if (claims.aud !== projectId || claims.iss !== 'https://securetoken.google.com/' + projectId ||
        claims.sub !== uid || !Number.isSafeInteger(expiry) || expiry <= now || expiry > now + 3_660_000) return null;
    return expiry;
  } catch { return null; }
}

// Not an IAM identity. Firestore itself verifies this Firebase-issued ID token and
// applies rules. Decoding here only adds a strict pilot/UID sanity check.
export function makePilotFirebaseIdToken({ projectId, mode = 'pilot', apiKey, email, password, uid, now = Date.now, fetcher = fetch }) {
  const { relayNames } = pushScope(projectId, mode);
  if (!KEY.test(apiKey ?? '') || !UID.test(uid ?? '') ||
      !relayNames.some(name => email === name + '@' + projectId + '.invalid') ||
      typeof password !== 'string' || password.length < 32 || password.length > 128) {
    throw new TypeError('Invalid isolated Firebase pilot identity');
  }
  let cached, pending;
  const get = async () => {
    try {
      const response = await fetcher(ENDPOINT + '?key=' + encodeURIComponent(apiKey), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
        body: JSON.stringify({email, password, returnSecureToken:true}), signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) throw new Error();
      const data = await response.json(), at = now();
      const expiry = validateIdToken(data?.idToken, projectId, uid, at);
      if (data?.localId !== uid || !expiry) throw new Error();
      cached = { token: data.idToken, validUntil: Math.min(expiry, at + 3_300_000) - 60_000 };
      return cached.token;
    } catch { throw new Error('Firebase pilot login failed'); }
  };
  return () => {
    if (cached && cached.validUntil > now()) return Promise.resolve(cached.token);
    pending ??= get().finally(() => { pending = undefined; });
    return pending;
  };
}
