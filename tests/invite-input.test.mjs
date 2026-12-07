import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeInviteCode, isValidInviteCode, formatInviteCode, inviteExpired } from '../src/lib/invites.ts';

test('invite input accepts copied separators and lowercase hexadecimal', () => {
  assert.equal(normalizeInviteCode(' ab-cdef\n123456 '), 'ABCDEF123456');
  assert.equal(formatInviteCode('abcdef123456'), 'ABCDEF 123456');
  assert.equal(isValidInviteCode('ab-cdef 123456'), true);
});

test('invite input rejects wrong characters and length before calling Firebase', () => {
  for (const invalid of ['ABCDEF12345', 'ABCDEFG12345', 'ABCDEF1234567', 'ABCDEF12345_', 'ABCDEF12345İ']) {
    assert.equal(isValidInviteCode(invalid), false, invalid);
  }
});

test('expired or invalid invite timestamps do not present a usable code', () => {
  const expires = '2026-12-07T16:00:00.000Z';
  assert.equal(inviteExpired(expires, Date.parse(expires) - 1), false);
  assert.equal(inviteExpired(expires, Date.parse(expires)), true);
  assert.equal(inviteExpired('n/a', 0), true);
});
