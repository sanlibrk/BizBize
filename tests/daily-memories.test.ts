import assert from 'node:assert/strict';
import { test } from 'node:test';
import { civilDate, civilLabel, isCivilDay, monthDays, monthKey, shiftMonth } from '../src/features/daily-memories/calendar';
import { translate } from '../src/i18n/translate';

test('calendar validates leap days and rejects overflowing or malformed civil dates', () => {
  assert.equal(isCivilDay('2024-02-29'), true);
  assert.equal(isCivilDay('2025-02-29'), false);
  assert.equal(isCivilDay('2026-04-31'), false);
  assert.equal(isCivilDay('2026-12-01'), true);
  assert.equal(isCivilDay('2026-1-1'), false);
  assert.equal(civilDate(new Date(2026, 0, 3, 0, 1)), '2026-01-03');
});

test('localized calendar grid starts on Monday in Turkish and Sunday in US English', () => {
  const tr = monthDays('2026-12', true);
  const en = monthDays('2026-12', false);
  assert.equal(tr.length, 42);
  assert.equal(en.length, 42);
  assert.equal(tr[0], '2026-11-30');
  assert.equal(en[0], '2026-11-29');
  assert.equal(tr.filter(day => monthKey(day) === '2026-12').length, 31);
  assert.equal(en.filter(day => monthKey(day) === '2026-12').length, 31);
});

test('month navigation crosses the year and civil-day labels preserve the chosen date', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(civilLabel('2026-12-07', 'en-US', { dateStyle: 'full' }), 'Monday, December 7, 2026');
  assert.match(civilLabel('2026-12-07', 'tr-TR', { dateStyle: 'full' }), /7 Aralık 2026/);
});

test('core memory UI actions are localized without translating user-authored note text', () => {
  assert.equal(translate('en', 'Takvimi aç'), 'Open calendar');
  assert.equal(translate('en', 'Anı notu yaz'), 'Write a memory note');
  assert.equal(translate('tr', 'Anılar'), 'Anılar');
});
