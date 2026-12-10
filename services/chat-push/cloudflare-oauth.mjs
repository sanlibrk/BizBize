// Google OAuth server-to-server; only a dedicated pilot service account is expected.
const URL = 'https://oauth2.googleapis.com/token';
const SCOPES = 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit';
const chars = new TextEncoder();
function b64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function makePilotAccessToken({ credentials, projectId, fetcher = fetch, now = Date.now, cryptoApi = crypto }) {
  if (credentials?.project_id !== projectId || !/^[a-z0-9-]+$/.test(projectId) ||
      typeof credentials.client_email !== 'string' || !credentials.client_email.endsWith('@' + projectId + '.iam.gserviceaccount.com') ||
      !credentials.private_key?.startsWith('-----BEGIN PRIVATE KEY-----')) {
    throw new Error('Pilot service account does not match the pilot project');
  }
  let cached, key, pending;
  async function renew() {
    const started = now();
    const raw = credentials.private_key.replace(/-----(?:BEGIN|END) PRIVATE KEY-----|\s/g, '');
    key ??= await cryptoApi.subtle.importKey('pkcs8', Uint8Array.from(atob(raw), c => c.charCodeAt(0)),
      {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['sign']);
    const issued = Math.floor(started / 1000);
    const body = {iss: credentials.client_email, scope: SCOPES, aud: URL, iat: issued, exp: issued + 600};
    const unsigned = [ {alg: 'RS256', typ: 'JWT'}, body ].map(v => b64url(chars.encode(JSON.stringify(v)))).join('.');
    const signature = b64url(new Uint8Array(await cryptoApi.subtle.sign('RSASSA-PKCS1-v1_5', key, chars.encode(unsigned))));
    const response = await fetcher(URL, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5_000),
      body: new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + signature}),
    });
    if (!response.ok) throw new Error('Pilot OAuth rejected');
    const v = await response.json();
    if (typeof v?.access_token !== 'string' || !v.access_token || v.token_type !== 'Bearer' ||
        !Number.isSafeInteger(v.expires_in) || v.expires_in <= 60) throw new Error('Unexpected pilot OAuth response');
    cached = { token: v.access_token, until: started + (Math.min(v.expires_in, 3600) - 60) * 1000 };
    return cached.token;
  }
  return async () => {
    if (cached?.until > now()) return cached.token;
    pending ??= renew().finally(() => { pending = undefined; });
    return pending;
  };
}
