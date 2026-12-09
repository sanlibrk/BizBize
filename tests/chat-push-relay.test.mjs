import test from 'node:test';
import assert from 'node:assert/strict';
import { createRelayLoop, getSparkMessageEvent, MAX_EVENTS_PER_DAY, PAGE_SIZE, POLL_MS, MAX_RECONNECT_MS } from '../services/chat-push/relay-loop.mjs';

const path = 'sparkPairs/ABCDEF123456/messages/01234567-89ab-4cde-8f01-23456789abcd';

test('relay forwards only the exact Spark message path to policy', async () => {
  const seen = [], query = [];
  const run = createRelayLoop({
    clock: () => 1_800_000_000_000,
    readPage: async options => {
      query.push(options);
      return query.length === 1 ? [
        {path:'couples/ABCDEF123456/messages/01234567-89ab-4cde-8f01-23456789abcd',cursor:1},
        {path,cursor:2},
      ] : [];
    },
    send: async x => seen.push(x),
  });
  assert.equal(await run(), POLL_MS);
  await run();
  assert.deepEqual(seen,[getSparkMessageEvent(path)]);
  assert.equal(query[0].after,null);
  assert.equal(query[1].after,2);
  assert.equal(query[0].limit,PAGE_SIZE);
});
test('producer backoff increases when index or Firestore unavailable', async () => {
  const run = createRelayLoop({readPage: async () => {throw Error('fake unavailable')}, send: async () => assert.fail()});
  assert.equal(await run(), POLL_MS*2);
  for(let i=0;i<7;i++) await run();
  assert.equal(await run(), MAX_RECONNECT_MS);
});
test('worker stops polling at daily event budget and resumes after date changes', async () => {
  let now = Date.UTC(2026,11,1), rowsRead = 0;
  const run = createRelayLoop({clock:()=>now,readPage:async({limit})=>{
    rowsRead+=limit; return Array.from({length:limit},(_,cursor)=>({cursor,path:'invalid'}));
  },send:async()=>assert.fail()});
  while (rowsRead < MAX_EVENTS_PER_DAY) assert.equal(await run(),POLL_MS);
  assert.equal(await run(), MAX_RECONNECT_MS);
  assert.equal(rowsRead, MAX_EVENTS_PER_DAY);
  now += 86400000;
  assert.equal(await run(),POLL_MS);
});
