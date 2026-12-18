// Stage only the notification changes on the reviewed post-sticker production Rules.
// The worker and the admin preview gate are intentionally outside this script.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const notificationBaselineHash = 'c748758af8d46c7cc74d23ad56a90c0e40d950a28ec6bce50081f7fd6b99837c';
const registrationStart = '    function validPushDevice(uid, d) {';
const registrationEnd = '    match /sparkBlocks/{uid}/accounts/{other} {';
const previewStart = '    // No queue body, no broad reads,';
const terminal = '    match /{document=**} { allow read, write: if false; }';

const usersStart = '    match /sparkUsers/{uid} {';
const usersEnd = '    match /sparkPairs/{pid} {';
export function prepareNotificationRules(raw, reference, { withPairProfiles = false } = {}) {
  const live = raw.trimEnd() + '\n';
  if (createHash('sha256').update(live).digest('hex') !== notificationBaselineHash)
    throw new Error('Production Rules changed. Inspect a fresh snapshot rather than overwriting it.');
  const section = (text, start, end) => {
    const i = text.indexOf(start);
    const j = text.indexOf(end, i + start.length);
    if (i < 0 || j < 0) throw new Error('Expected notification Rules markers not found.');
    return text.slice(i, j);
  };

  const registration = section(reference, registrationStart, registrationEnd);
  const preview = section(reference, previewStart, terminal);
  const candidate = live.replace(section(live, registrationStart, registrationEnd), () => registration)
    .replace(terminal, () => preview + terminal);
  return withPairProfiles ? candidate.replace(section(live, usersStart, usersEnd), () => section(reference, usersStart, usersEnd)) : candidate;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [input, output, flag, ...rest] = process.argv.slice(2);
  if (!input || !output?.endsWith('.release-candidate.rules') || input === output || (flag && flag !== '--with-pair-profiles') || rest.length)
    throw new Error('Usage: prepare-notification-hotfix.mjs reviewed-production.rules new.release-candidate.rules [--with-pair-profiles]');
  const reference = readFileSync(new URL('../firebase/rules-candidates/ios-0.1.1-build7.release-candidate.rules', import.meta.url), 'utf8');
  writeFileSync(output, prepareNotificationRules(readFileSync(input, 'utf8'), reference, { withPairProfiles: flag === '--with-pair-profiles' }), { flag:'wx', mode:0o600 });
}
