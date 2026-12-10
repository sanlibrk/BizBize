import { readFileSync, writeFileSync } from 'node:fs';
const [projectId, out] = process.argv.slice(2);
if (projectId !== 'biz-bize-65c02' || !out?.endsWith('.release-candidate.rules')) {
  throw new Error('A release candidate requires the exact BizBize project and a separate output file.');
}
const marker = '    match /{document=**} { allow read, write: if false; }';
const base = readFileSync(new URL('../firebase/firestore.spark.rules', import.meta.url), 'utf8');
const fragment = readFileSync(new URL('../firebase/push-pilot.rules.fragment', import.meta.url), 'utf8');
if (base.split(marker).length !== 2) throw new Error('Unexpected base rules');
let scoped = fragment.replaceAll('pushPilot','pushRelease');
const devices = '    match /sparkPushDevices/{uid} {';
const condition = 'allow get: if pilotRelay() && resource.data.owner == uid';
if (scoped.split(devices).length !== 2 || scoped.split(condition).length !== 2) {
  throw new Error('Release device rules require a current per-recipient claim.');
}
scoped = scoped.replace(devices, () => `
    function releaseAccessPath(uid) {
      return /databases/$(database)/documents/pushReleaseAccess/$(uid);
    }
    function freshReleaseAccess(uid) {
      let access = get(releaseAccessPath(uid)).data;
      return access.claimed_at > request.time - duration.value(25, 's')
        && access.pair_id == resource.data.pair_id;
    }
    match /pushReleaseAccess/{uid} {
      allow create, update: if pilotRelay()
        && request.resource.data.keys().hasOnly(['pair_id', 'message_id', 'claimed_at'])
        && request.resource.data.claimed_at == request.time
        && getAfter(/databases/$(database)/documents/pushReleaseDispatch/$(request.resource.data.message_id)).data.claimed_at == request.time
        && get(/databases/$(database)/documents/pushReleaseQueue/$(request.resource.data.message_id)).data.pair_id == request.resource.data.pair_id
        && get(/databases/$(database)/documents/pushReleaseQueue/$(request.resource.data.message_id)).data.recipient == uid;
    }
` + devices).replace(condition, condition + ' && freshReleaseAccess(uid)');
writeFileSync(out, base.replace(marker, () => scoped + marker), { flag:'wx', mode:0o600 });
