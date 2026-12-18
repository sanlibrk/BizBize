import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import test from 'node:test';

test('release profile editing stays off until its own Rules and index checks are acknowledged', () => {
  const {build}=JSON.parse(readFileSync(new URL('../eas.json',import.meta.url)));
  const profile=build['ios-store-push-profile-archive'];
  assert.equal(profile.extends,'ios-store-push-sound-preview-archive');
  assert.deepEqual(profile.env,{EXPO_PUBLIC_BIZBIZE_PAIR_PROFILE:'1'});
  const run=(ack,enabled)=>spawnSync(process.execPath,['-e',"require('./app.config.js')({config:{}})"],{
    encoding:'utf8',env:{...process.env,BIZBIZE_IOS_CHAT_PUSH:'false',EXPO_PUBLIC_FIREBASE_USE_EMULATORS:'0',
      EXPO_PUBLIC_FIREBASE_PRODUCT:'spark-notes',EXPO_PUBLIC_FIREBASE_PROJECT_ID:'biz-bize-65c02',
      EXPO_PUBLIC_BIZBIZE_PAIR_PROFILE:enabled,BIZBIZE_PAIR_PROFILE_RULES_ACKNOWLEDGED:ack},
  });
  assert.equal(run('','0').status,0);
  assert.match(run('','1').stderr,/pair profile Rules and the avatar index exemption/);
  assert.equal(run('1','1').status,0);
  const {fieldOverrides}=JSON.parse(readFileSync(new URL('../firebase/firestore.indexes.json',import.meta.url)));
  assert.ok(fieldOverrides.some(x=>x.collectionGroup==='sparkUsers'&&x.fieldPath==='avatar'&&x.indexes.length===0));
});
