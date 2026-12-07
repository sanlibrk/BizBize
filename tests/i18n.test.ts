import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { english } from '../src/i18n/catalog';
import { german } from '../src/i18n/german';
import { errorSource, intlLocale, parseLanguage, translate } from '../src/i18n/translate';
import { privacySections, termsSections } from '../src/content/policies';
import { dateLabel, relativeTime } from '../src/domain';

test('the persisted preference accepts only a supported language and defaults to Turkish', () => {
  assert.equal(parseLanguage('en'), 'en');
  assert.equal(parseLanguage('de'), 'de');
  assert.equal(intlLocale('de'), 'de-DE');
  for (const saved of ['tr', 'fr', 'EN', '', null]) assert.equal(parseLanguage(saved), 'tr');
  assert.equal(intlLocale('en'), 'en-US');
  assert.equal(intlLocale('tr'), 'tr-TR');
});

test('Turkish copy is preserved and English uses the same values and project name', () => {
  assert.equal(translate('tr', 'Şifreyi kaydet'), 'Şifreyi kaydet');
  assert.equal(translate('en', 'Şifreyi kaydet'), 'Save password');
  assert.equal(translate('en', '{0}, {1} · yer seçildi', '41.0', '29.0'), '41.0, 29.0 · place selected');
  assert.equal(translate('en', 'Biz Bize'), 'Biz Bize');
  assert.equal(translate('en', 'toString'), 'toString'); // inherited object fields are not copy keys
});

test('English covers the full privacy policy and terms', () => {
  for (const [title, body] of [...privacySections, ...termsSections]) {
    assert.notEqual(translate('en', title), title);
    assert.notEqual(translate('en', body), body);
  }
});

test('dates and relative time follow the selected language without changing input format', () => {
  assert.match(dateLabel('2026-12-07', 'en'), /December/);
  assert.match(dateLabel('2026-12-07', 'tr'), /Aralık/);
  const now = Date.parse('2026-12-08T12:00:00Z');
  assert.equal(relativeTime('2026-12-07T11:59:00Z', now, 'en'), '1 day ago');
  assert.equal(relativeTime('2026-12-08T11:58:00Z', now, 'tr'), '2 dk önce');
});

test('known errors translate and raw SDK messages are not surfaced to users', () => {
  assert.equal(translate('en', errorSource(new Error('Kod geçersiz, kullanılmış veya süresi dolmuş.'))),
    'This code is invalid, expired, or already used.');
  const sdkError = Object.assign(new Error('sensitive SDK diagnostics'), { code: 'functions/permission-denied' });
  assert.equal(translate('en', errorSource(sdkError)), 'You don’t have permission to do that.');
  assert.equal(translate('en', errorSource(new Error('private internal diagnostics'))), 'Could not complete the action.');
});

test('all literal translation calls in app screens resolve to catalog entries', () => {
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
    .flatMap(entry => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);
  for (const file of ['src/screens', 'src/app', 'src/components'].flatMap(walk).filter(file => file.endsWith('.tsx'))) {
    const text = readFileSync(file, 'utf-8');
    for (const [, encoded] of text.matchAll(/\bt\(("(?:[^"\\]|\\.)*")/g)) {
      const key = JSON.parse(encoded) as string;
      assert.ok(Object.hasOwn(english, key), `${file}: missing “${key}”`);
    }
  }
});

test('German covers the English catalog, including interpolation values', () => {
  assert.deepEqual(Object.keys(german).sort(), Object.keys(english).sort());
  for (const key of Object.keys(english) as (keyof typeof english)[]) {
    assert.ok(german[key].trim(), key);
    const parameters = (text: string) => (text.match(/\{\d+\}/g) ?? []).sort();
    assert.deepEqual(parameters(german[key]), parameters(english[key]), key);
  }
  assert.equal(translate('de', 'Şifremi unuttum'), 'Passwort vergessen?');
  assert.match(dateLabel('2026-12-07', 'de'), /Dezember/);
  assert.equal(translate('de', '{0} dk önce', 2), 'Vor 2 Min.');
});
