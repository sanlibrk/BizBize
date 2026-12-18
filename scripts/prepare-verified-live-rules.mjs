import { includePushPreview } from './live-rules-preview.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const [snapshotPath, out] = process.argv.slice(2);
if (!snapshotPath || !out?.endsWith('.release-candidate.rules') || snapshotPath === out) {
  throw new Error('Usage: prepare-verified-live-rules.mjs live-snapshot.rules new.release-candidate.rules');
}
const live = readFileSync(snapshotPath, 'utf8').trimEnd() + '\n';
if (createHash('sha256').update(live).digest('hex') !== '988134d07da0dbcec0423225181d8c8afa6098a9497265f713f9afbc076cc6bf') {
  throw new Error('Live rules differ from the reviewed snapshot; stop and reconcile before staging.');
}
const app = readFileSync(new URL('../firebase/firestore.spark.rules', import.meta.url), 'utf8');
const relay = '    // Suite-specific read-only identity selected by console admins. No client may modify this record.\n';
const deny = '    match /{document=**} { allow read, write: if false; }';
if (live.split(relay).length !== 2 || live.split(deny).length !== 2 || app.split(deny).length !== 2 || app.includes(relay)) {
  throw new Error('Unexpected rules structure.');
}
const currentRelay = live.split(relay)[1].split(deny)[0];
const reviewed=readFileSync(new URL('../firebase/rules-candidates/ios-0.1.1-build7.release-candidate.rules',import.meta.url),'utf8');
const relayWithPreview=includePushPreview(currentRelay,reviewed);
writeFileSync(out, app.replace(deny, () => relay + relayWithPreview + deny), { flag: 'wx', mode: 0o600 });
