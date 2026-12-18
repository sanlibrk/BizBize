// Apply only the sticker-related changes to a known Firestore baseline.
// Never deploy the general development rules over the production relay rules.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const baselineHash = '988134d07da0dbcec0423225181d8c8afa6098a9497265f713f9afbc076cc6bf';

export function prepareStickerRules(raw, app) {
  const live = raw.trimEnd() + '\n';
  if (createHash('sha256').update(live).digest('hex') !== baselineHash)
    throw new Error('Unexpected rules baseline. Review the current production rules first.');
  const start = '      match /messages/{id} {';
  const end = '        function sharedTaskApproval(';
  function split(source) {
    const head = source.indexOf(start), tail = source.indexOf(end, head);
    if (head < 0 || tail < 0) throw new Error('Could not locate message create policy.');
    return [source.slice(0, head), source.slice(head, tail), source.slice(tail)];
  }
  const [prefix, original, suffix] = split(live);
  const [, current] = split(app);
  const copy = (from, to) => {
    const a = current.indexOf(from), b = current.indexOf(to, a + from.length);
    if (a < 0 || b < 0) throw new Error('Missing expected message policy.');
    return current.slice(a, b);
  };
  let merged = original;
  const replace = (needle, value) => {
    if (merged.split(needle).length !== 2) throw new Error('Unexpected message policy shape.');
    merged = merged.replace(needle, () => value);
  };
  replace('        allow read: if paired(pid) || ownRecord(pid);\n', copy('        allow read:', '        function validReply'));
  const create = '        allow create: if paired(pid) && validVoice';
  replace(create, copy('        function validSticker', '        allow create:') +
    '        allow create: if paired(pid) && validPersonalSticker(request.resource.data) && validVoice');
  replace("'push_queued_at','task_scope','reply_to','voice_bytes'", "'server_created_at','push_queued_at','delivery_v','task_scope','reply_to','sticker_id','photo_sticker','voice_bytes'");
  replace('          && validReply(request.resource.data)\n',
    copy("          && (!('server_created_at'", "          && (!('task_scope'"));
  return prefix + merged + suffix;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [snapshot, output] = process.argv.slice(2);
  if (!snapshot || !output?.endsWith('.release-candidate.rules') || snapshot === output)
    throw new Error('Usage: prepare-sticker-hotfix.mjs reviewed-production.rules new.release-candidate.rules');
  const app = readFileSync(new URL('../firebase/firestore.spark.rules', import.meta.url), 'utf8');
  writeFileSync(output, prepareStickerRules(readFileSync(snapshot, 'utf8'), app), { flag:'wx', mode:0o600 });
}
