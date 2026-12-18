import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requestLocationFocus, resolveLocationFocus, sharedLocationFor } from '../src/lib/locationFocus';
import type { LiveLocation } from '../src/types';

const member = (user_id: string) => ({ user_id, couple_id: 'pair', slot: 1 });
const point = (user_id: string, latitude: number, longitude: number): LiveLocation => ({
  ...member(user_id), latitude, longitude, sharing: true, accuracy: null,
  captured_at: '2026-12-15T00:00:00.000Z', updated_at: '2026-12-15T00:00:00.000Z',
});
const own = point('me', 25, 18);
const partner = point('partner', 26, 19);
const targets = { own, partner };

test('each control focuses its own target, including an older shared location', () => {
  const ownRequest = requestLocationFocus(targets, 'own', 'scope');
  const partnerRequest = requestLocationFocus(targets, 'partner', 'scope');
  assert.deepEqual(resolveLocationFocus(ownRequest, targets, 'scope'), { latitude: 25, longitude: 18 });
  assert.deepEqual(resolveLocationFocus(partnerRequest, targets, 'scope'), { latitude: 26, longitude: 19 });
});

test('missing target never jumps to the other person', () => {
  assert.equal(requestLocationFocus({ own: undefined, partner }, 'own', 'scope'), undefined);
  assert.equal(requestLocationFocus({ own, partner: undefined }, 'partner', 'scope'), undefined);
});

test('only matching members with currently shared, valid coordinates are targets', () => {
  const locations = [{ ...partner, couple_id: 'another-pair' }, { ...partner, sharing: false },
    { ...partner, longitude: 181 }, { ...partner, latitude: NaN }, own, partner];
  assert.equal(sharedLocationFor(locations.slice(0, -1), member('partner')), undefined);
  assert.equal(sharedLocationFor(locations, member('partner')), partner);
  assert.equal(sharedLocationFor(locations, member('me')), own);
  assert.equal(sharedLocationFor(locations, undefined), undefined);
});

test('a pending request is discarded when sharing or session changes', () => {
  const request = requestLocationFocus(targets, 'partner', 'scope');
  assert.equal(resolveLocationFocus(request, { own, partner: undefined }, 'scope'), undefined);
  assert.equal(resolveLocationFocus(request, targets, 'new-session'), undefined);
  assert.equal(resolveLocationFocus(request, { own, partner: { ...partner, user_id: 'new-partner' } }, 'scope'), undefined);
});

test('live refresh does not pull the map, but tapping the same icon again can recenter', () => {
  const first = requestLocationFocus(targets, 'own', 'scope');
  const updated = { own: { ...own, latitude: 27 }, partner };
  assert.deepEqual(resolveLocationFocus(first, updated, 'scope'), { latitude: 25, longitude: 18 });
  const second = requestLocationFocus(updated, 'own', 'scope');
  assert.deepEqual(resolveLocationFocus(second, updated, 'scope'), { latitude: 27, longitude: 18 });
  assert.notEqual(second?.point, requestLocationFocus(updated, 'own', 'scope')?.point);
});
