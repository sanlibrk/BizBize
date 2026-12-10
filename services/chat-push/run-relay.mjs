import { createRequire } from 'node:module';
import { setTimeout as wait } from 'node:timers/promises';
import { makeChatPushSender } from './sender.mjs';
import { makeExpoPushTransport } from './expo-transport.mjs';
import { makeFirestoreChatPushStore } from './firestore-store.mjs';
import { createRelayLoop } from './relay-loop.mjs';

const env = process.env;
const projectId = env.BIZBIZE_PUSH_FIREBASE_PROJECT;
const accessToken = env.BIZBIZE_PUSH_EXPO_ACCESS_TOKEN;
if (env.BIZBIZE_RUN_PRIVATE_PUSH_RELAY !== 'true' || !projectId || !accessToken) {
  console.error('Relay inactive: enable explicitly and provide private project configuration.');
  process.exit(1);
}
const load = createRequire(new URL('../../firebase/functions/package.json', import.meta.url));
const { applicationDefault, initializeApp } = load('firebase-admin/app');
const { getFirestore, FieldPath, Timestamp } = load('firebase-admin/firestore');
const { getAuth } = load('firebase-admin/auth');
const app = initializeApp({ projectId, credential: applicationDefault() });
const db = getFirestore(app);
const auth = getAuth(app);

async function removeDeadDevice(token) {
  // Private collection, never queried by clients. The small limit tolerates duplicate stale registrations.
  const current = await db.collection('sparkPushDevices').where('token', '==', token).limit(3).get();
  for (const row of current.docs) {
    await db.runTransaction(async tx => {
      const live = await tx.get(row.ref);
      if (live.data()?.token === token) tx.delete(row.ref);
    });
  }
}
const queue = new Map();
async function onTicket(record) {
  if (record.state === 'device-not-registered') { await removeDeadDevice(record.token); return; }
  if (queue.size < 250) queue.set(record.ticketId, { token: record.token, expiresAt: Date.now() + 45 * 60_000, checkAt: Date.now() + 15 * 60_000 });
}
async function checkReceipts() {
  const now = Date.now();
  for (const [id, r] of queue) if (r.expiresAt <= now) queue.delete(id);
  const eligible = Array.from(queue, ([id, r]) => r.checkAt <= now ? id : null).filter(Boolean).slice(0, 50);
  if (!eligible.length) return;
  for (const id of eligible) queue.get(id).checkAt = now + 3 * 60_000;
  const result = await fetch('https://exp.host/--/api/v2/push/getReceipts', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8_000),
    headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type':'application/json' },
    body: JSON.stringify({ ids: eligible }),
  });
  if (!result.ok) return;
  const data = (await result.json())?.data;
  if (!data || Array.isArray(data) || typeof data !== 'object') return;
  for (const id of eligible) {
    if (!Object.hasOwn(data, id)) continue;
    const receipt = data[id], ticket = queue.get(id);
    if (receipt?.status === 'error' && receipt.details?.error === 'DeviceNotRegistered' && ticket) await removeDeadDevice(ticket.token);
    queue.delete(id);
  }
}
const send = makeChatPushSender({ store: makeFirestoreChatPushStore(db, auth),
  transport: makeExpoPushTransport({ accessToken, onTicket }) });
const pass = createRelayLoop({ send, readPage: async ({ after, minTime, limit }) => {
  let request = db.collectionGroup('messages').where('push_queued_at', '>=', Timestamp.fromMillis(minTime))
    .orderBy('push_queued_at').orderBy(FieldPath.documentId()).limit(limit).select('push_queued_at');
  if (after && after.get('push_queued_at')?.toMillis() >= minTime) request = request.startAfter(after);
  const snapshot = await request.get();
  return snapshot.docs.map(row => ({ cursor: row, path: row.ref.path }));
} });

const stop = new AbortController();
for (const event of ['SIGINT','SIGTERM']) process.on(event, () => stop.abort());
console.log('BizBize private push relay started; notification payloads and tokens are not logged.');
while (!stop.signal.aborted) {
  const delay = await pass();
  try { await checkReceipts(); } catch { /* transient receipt failure, scheduled retry */ }
  try { await wait(delay, undefined, {signal:stop.signal}); } catch { break; }
}
