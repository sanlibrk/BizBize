import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chatDisplayName, cleanProfileName, privatePartnerScope } from '../src/lib/chatDisplayName';

test('a private nickname wins over the profile, and deleting it restores the profile', () => {
  assert.equal(chatDisplayName(' Canım ', 'Deniz', 'Sohbet'), 'Canım');
  assert.equal(chatDisplayName(' ', 'Deniz', 'Sohbet'), 'Deniz');
  assert.equal(chatDisplayName('', undefined, 'Sohbet'), 'Sohbet');
  assert.equal(cleanProfileName('  A\nB\u202e '), 'AB');
});
test('nickname storage is isolated by viewer, pair and partner', () => {
  const scope = privatePartnerScope('a','p','b');
  assert.notEqual(scope, privatePartnerScope('b','p','a'));
  assert.notEqual(scope, privatePartnerScope('a','p2','b'));
  assert.notEqual(scope, privatePartnerScope('a','p','c'));
  assert.equal(privatePartnerScope('a','p','b',true), '');
  assert.equal(privatePartnerScope('a','p','a'), '');
});
