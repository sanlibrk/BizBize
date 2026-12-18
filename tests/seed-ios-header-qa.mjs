import assert from 'node:assert/strict';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp, writeBatch } from 'firebase/firestore';

const loopback = '127.0.0.1';
const projectId = 'demo-yanyana';
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, loopback + ':8185');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, loopback + ':9099');
const auth = 'http://' + loopback + ':9099/identitytoolkit.googleapis.com/v1/';
const password = 'LocalQa12345';
async function authPost(path, body, admin = false) {
  const response = await fetch(auth + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(admin ? { Authorization: 'Bearer owner' } : {}) },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(path + ': ' + await response.text());
  return await response.json();
}
async function user(email) {
  const { localId } = await authPost('accounts:signUp?key=demo-key-not-a-secret', { email, password, returnSecureToken: true });
  await authPost('projects/' + projectId + '/accounts:update', { localId, emailVerified: true }, true);
  const session = await authPost('accounts:signInWithPassword?key=demo-key-not-a-secret', { email, password, returnSecureToken: true });
  assert.equal(JSON.parse(Buffer.from(session.idToken.split('.')[1], 'base64url')).email_verified, true);
  return localId;
}
const [viewer, peer] = await Promise.all([user('viewer@example.test'), user('partner@example.test')]);
const env = await initializeTestEnvironment({ projectId });
try {
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    const id = 'QAHD1234QAHD', pair = doc(db, 'sparkPairs', id), created = Timestamp.now();
    const batch = writeBatch(db);
    batch.set(pair, { members: [viewer, peer], status: 'active', created_at: created });
    batch.set(doc(db, 'sparkUsers', viewer), { pair_id: id, display_name: 'Ekin' });
    batch.set(doc(db, 'sparkUsers', peer), { pair_id: id, display_name: 'Deniz', avatar: { kind: 'Teddy' } });
    batch.set(doc(pair, 'messages', 'qa-message'), { body: 'Bugün kahveye ne dersin?', kind: 'text',
      author_id: peer, couple_id: id, created_at: created.toDate().toISOString(), completed_at: null, memory_id: null });
    await batch.commit();
    await setDoc(doc(pair, 'presence', peer), {
      pair_id: id, online_enabled: true, last_seen_enabled: true, signal_at: Timestamp.now(),
    });
  });
  console.log('Seeded two verified synthetic profiles in the loopback emulator.');
} finally {
  await env.cleanup();
}
