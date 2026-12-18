import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { includePushPreview } from '../scripts/live-rules-preview.mjs';
const candidate=readFileSync(new URL('../firebase/rules-candidates/ios-0.1.1-build7.release-candidate.rules',import.meta.url),'utf8');
test('generator preserves verified relay text and adds one exact admin-gated preview grant, never a list grant',()=>{
  const relayTail='    function selectedLiveRelay() { return true; }\n';
  const merged=includePushPreview(relayTail,candidate);
  assert.ok(merged.startsWith(relayTail));
  assert.equal(merged.split('function eligibleReleasePreview(').length,2);
  assert.ok(merged.includes("get('contentPreviewEnabled', false) == true"));
  assert.ok(!merged.includes('allow list'));
  assert.equal(includePushPreview(merged,candidate),merged);
  assert.throws(()=>includePushPreview(merged.replace('duration.value(25','duration.value(7'),candidate),/differ/);
  assert.throws(()=>includePushPreview(relayTail,candidate.replace('allow get: if pilotRelay() && eligibleReleasePreview(', 'allow list: if pilotRelay() && eligibleReleasePreview(')),/shape/);
});
