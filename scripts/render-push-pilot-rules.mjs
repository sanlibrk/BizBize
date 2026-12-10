import { readFileSync, writeFileSync } from 'node:fs';

const projectId = process.argv[2];
if (!/^biz-bize-push-pilot-[a-z0-9]{4,10}$/.test(projectId ?? '')) {
  throw new Error('Refusing non-pilot project');
}
const base = readFileSync(new URL('../firebase/firestore.spark.rules', import.meta.url), 'utf8');
const overlay = readFileSync(new URL('../firebase/push-pilot.rules.fragment', import.meta.url), 'utf8');
const marker = '    match /{document=**} { allow read, write: if false; }';
if (base.split(marker).length !== 2) throw new Error('Unexpected base rules');
const out = process.argv[3];
if (!out || !out.endsWith('.pilot.rules')) throw new Error('Use a separate .pilot.rules output file');
writeFileSync(out, base.replace(marker, () => overlay + marker), { flag:'wx', mode:0o600 });
