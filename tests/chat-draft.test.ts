import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createChatDraft } from '../src/lib/chatDraft';

test('chat drafts survive screen subscriptions without persisting or crossing scope',()=>{
  const drafts=createChatDraft();
  drafts.setScope('alice:pair1');
  let changes=0;
  const unsubscribe=drafts.subscribe(()=>{changes++;});
  drafts.write('alice:pair1','Görüşürüz');
  assert.equal(changes,1);
  unsubscribe();
  assert.equal(drafts.read('alice:pair1').text,'Görüşürüz');
  assert.equal(drafts.read('bob:pair1').text,'');
  drafts.setScope('alice:pair2');
  drafts.write('alice:pair1','stale write');
  assert.equal(drafts.read('alice:pair2').text,'');
  drafts.setScope('alice:pair1');
  assert.equal(drafts.read('alice:pair1').text,'');
  drafts.setScope(undefined);
  drafts.write(undefined,'anonymous');
  assert.equal(drafts.read(undefined).text,'');
});

test('only a successful send of the same draft revision clears it',()=>{
  const drafts=createChatDraft();
  const scope='alice:pair1';
  drafts.setScope(scope);
  drafts.write(scope,'first');
  const outgoing=drafts.read(scope);
  drafts.write(scope,'second');
  drafts.write(scope,'first');
  drafts.clearSent(scope,outgoing);
  assert.equal(drafts.read(scope).text,'first');
  drafts.clearSent(scope,drafts.read(scope));
  assert.equal(drafts.read(scope).text,'');
  drafts.write(scope,'x'.repeat(2500));
  assert.equal(drafts.read(scope).text.length,2000);
});
