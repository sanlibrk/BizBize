import test from 'node:test';
import assert from 'node:assert/strict';
import { makeChatPushSender } from '../services/chat-push/sender.mjs';

const now = 1_800_000_000_000;
const event = { pairId: 'ABCDEF123456', messageId: '01234567-89ab-4cde-8f01-23456789abcd' };
const token = 'ExpoPushToken[fixture_123456789]';
const base = () => ({
  message: {
    id: event.messageId, coupleId: event.pairId, authorId: 'u1', kind: 'text',
    committedAtMs: now - 500, body: 'PRIVATE',
  },
  pair: { id: event.pairId, status: 'active', members: ['u1', 'u2'] },
  senderAccount: { id: 'u1', enabled: true, pairId: event.pairId },
  recipientAccount: { id: 'u2', enabled: true, pairId: event.pairId },
  device: { owner: 'u2', token, language: 'de', platform: 'ios', optIn: true,
    sessionActive: true, optedInAtMs: now - 750, expiresAtMs: now + 500 },
  blocked: false,
  revision: 'canonical-fixture',
});

function fixture(record = base(), { validRevision = true, reject = false } = {}) {
  const reservations = [], delivered = [], seen = new Set();
  let reads = 0;
  const send = makeChatPushSender({
    clock: () => now,
    store: {
      readCanonical: async () => { reads++; return record; },
      reserveIfEligible: async input => {
        reservations.push(input);
        if (!validRevision || seen.has(input.eventKey)) return false;
        seen.add(input.eventKey);
        return true;
      },
    },
    transport: { send: async payload => {
      delivered.push(payload);
      if (reject) throw new Error('provider error with token');
    } },
  });
  return { send, delivered, reservations, reads: () => reads };
}

test('only an existing, fresh partner message gets a generic localized payload', async () => {
  const f = fixture();
  assert.equal(await f.send(event), 'accepted-by-transport');
  assert.deepEqual(f.delivered, [{
    to: token,
    title: 'BizBize Hasbihal',
    body: 'Du hast eine neue Nachricht.',
    data: { type: 'chat-message' },
    expiration: Math.floor((now - 500 + 90_000) / 1000),
  }]);
  assert.equal(f.reservations[0].minIntervalMs, 15_000);
  assert.equal(f.reservations[0].limitPerMinute, 10);
  assert.equal(f.reservations[0].revision, 'canonical-fixture');
  assert.equal(f.reservations[0].recipientId, 'u2');
  assert.match(f.reservations[0].eventKey, /^[a-f0-9]{64}$/);
});

test('invalid paths never hit the trusted data store', async () => {
  const f = fixture();
  assert.equal(await f.send({ ...event, pairId: 'nope' }), 'skipped');
  assert.equal(await f.send({ ...event, messageId: '../other' }), 'skipped');
  assert.equal(f.reads(), 0);
});

const inactiveCases = [
  ['missing committed document', x => {x.message = undefined}],
  ['wrong message document', x => {x.message.id = 'elsewhere'}],
  ['message belongs to a different pair', x => {x.message.coupleId = 'BBBBBBBBBBBB'}],
  ['task, not private message', x => {x.message.kind = 'task'}],
  ['message retracted before delivery', x => {x.message.deleted = true}],
  ['historical replay', x => {x.message.committedAtMs = now - 91_000}],
  ['future timestamp', x => {x.message.committedAtMs = now + 10}],
  ['closed pairing', x => {x.pair.status = 'closed'}],
  ['pending pairing', x => {x.pair.status = 'pending'}],
  ['wrong pair', x => {x.pair.id = 'BBBBBBBBBBBB'}],
  ['no second peer', x => {x.pair.members = ['u1']}],
  ['sender is not a member', x => {x.message.authorId = 'u9'}],
  ['block exists', x => {x.blocked = true}],
  ['block status unavailable', x => {x.blocked = undefined}],
  ['sender no longer paired', x => {x.senderAccount.pairId = undefined}],
  ['recipient no longer paired', x => {x.recipientAccount.pairId = undefined}],
  ['recipient account disabled', x => {x.recipientAccount.enabled = false}],
  ['device is owned by sender', x => {x.device.owner = 'u1'}],
  ['permission or opt-in off', x => {x.device.optIn = false}],
  ['recipient signed out', x => {x.device.sessionActive = false}],
  ['notification opt-in happened after the message', x => {x.device.optedInAtMs = now}],
  ['device registration expired', x => {x.device.expiresAtMs = now}],
  ['unrecognized push token', x => {x.device.token = 'not-a-token'}],
  ['unsupported platform', x => {x.device.platform = 'web'}],
  ['canonical transaction revision unavailable', x => {x.revision = undefined}],
];
for (const [name, mutate] of inactiveCases) test('does not send: ' + name, async () => {
  const data = base();
  mutate(data);
  const f = fixture(data);
  assert.equal(await f.send(event), 'skipped');
  assert.equal(f.delivered.length, 0);
  assert.equal(f.reservations.length, 0);
});

test('a revocation between snapshot and reservation fails closed', async () => {
  const f = fixture(base(), { validRevision: false });
  assert.equal(await f.send(event), 'skipped');
  assert.equal(f.delivered.length, 0);
});

test('concurrent retries reserve only one delivery', async () => {
  const f = fixture();
  assert.deepEqual((await Promise.all([f.send(event), f.send(event)])).sort(), ['accepted-by-transport', 'skipped']);
  assert.equal(f.delivered.length, 1);
});

test('an ambiguous transport failure is not reported as delivered or retried', async () => {
  const f = fixture(base(), { reject: true });
  assert.equal(await f.send(event), 'transport-unconfirmed');
  assert.equal(await f.send(event), 'skipped');
  assert.equal(f.delivered.length, 1);
});

import { makeExpoPushTransport } from '../services/chat-push/expo-transport.mjs';

test('Expo adapter never sends secrets through redirects and records the accepted ticket privately', async () => {
  const tickets = [];
  const transfer = makeExpoPushTransport({
    accessToken: 'synthetic',
    onTicket: async value => { tickets.push(value); },
    fetcher: async (url, init) => {
      assert.equal(url, 'https://exp.host/--/api/v2/push/send');
      assert.equal(init.redirect, 'error');
      assert.equal(init.headers.Authorization, 'Bearer synthetic');
      assert.deepEqual(JSON.parse(init.body), { to: token, body: 'generic' });
      return { ok: true, json: async () => ({ data: { status: 'ok', id: 'fixture-ticket' } }) };
    },
  });
  await transfer.send({ to: token, body: 'generic' });
  assert.deepEqual(tickets, [{state: 'accepted', ticketId: 'fixture-ticket', token}]);
});

test('Expo HTTP 200 error is not accepted; an unregistered token is passed only to the private sink', async () => {
  const tickets = [];
  const transfer = makeExpoPushTransport({
    accessToken: 'synthetic',
    onTicket: async value => { tickets.push(value); },
    fetcher: async () => ({ ok: true, json: async () => ({ data: { status: 'error', details: { error: 'DeviceNotRegistered' } } }) }),
  });
  await assert.rejects(transfer.send({ to: token }), /did not issue an accepted ticket/);
  assert.deepEqual(tickets, [{ state: 'device-not-registered', token }]);
});
