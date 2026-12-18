// Only extends the reviewed live sticker baseline by one optional device-scoped field.
// Fail closed if production changed; refresh and review the exact live source before reuse.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const tones = JSON.parse(readFileSync(new URL('../config/chat-push-tones.json', import.meta.url), 'utf8'));

const [before, after] = process.argv.slice(2);
assert.ok(before && after, 'Usage: node scripts/prepare-notification-sound-rules.mjs live.rules sound-only.rules');
const source = readFileSync(before, 'utf8');
assert.equal(createHash('sha256').update(source).digest('hex'),
  'c748758af8d46c7cc74d23ad56a90c0e40d950a28ec6bce50081f7fd6b99837c',
  'Live snapshot differs from reviewed baseline. Review the new release before preparing changes.');
const keys = "d.keys().hasOnly(['owner','pair_id','registration_id','platform','optIn','sessionActive','token','language','optedInAt','expiresAt'])";
const anchor = "&& d.platform == 'ios' && d.optIn == true && d.sessionActive == true && d.language in ['tr','en','de']";
assert.equal(source.split(keys).length, 2);
assert.equal(source.split(anchor).length, 2);
const allowlist = Object.keys(tones).map(tone => `'${tone}'`).join(',');
const candidate = source.replace(keys, keys.replace("'expiresAt'", "'expiresAt','soundPreference'"))
  .replace(anchor, `${anchor}\n        && (!('soundPreference' in d) || d.soundPreference in [${allowlist}])`);
writeFileSync(after, candidate, { flag: 'wx' });
