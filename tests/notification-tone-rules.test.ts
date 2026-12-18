import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteField, doc, getDoc, serverTimestamp, setDoc, Timestamp, updateDoc } from 'firebase/firestore';

test('notification tones modify only verified owner registration and allow the legacy silent shape', {
  skip:!process.env.FIRESTORE_EMULATOR_HOST, timeout:30000,
},async()=>{
  const env=await initializeTestEnvironment({projectId:'demo-biz-notification-tones',firestore:{
    rules:await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/firestore.spark.rules','utf8')}});
  try{
    const pid='AABBCC123456';
    const a=env.authenticatedContext('alice',{email_verified:true}).firestore();
    const b=env.authenticatedContext('bob',{email_verified:true}).firestore();
    const unverified=env.authenticatedContext('alice',{email_verified:false}).firestore();
    const reg=(db:typeof a)=>doc(db,'sparkPushDevices','alice');
    await env.withSecurityRulesDisabled(async ctx=>{
      const db=ctx.firestore();
      await setDoc(doc(db,'sparkPairs',pid),{status:'active',members:['alice','bob']});
      await setDoc(doc(db,'sparkUsers','alice'),{pair_id:pid});
      await setDoc(doc(db,'sparkUsers','bob'),{pair_id:pid});
    });
    const base={
      owner:'alice', pair_id:pid, registration_id:'07654321-1234-4321-abcd-123456789101',
      token:'ExpoPushToken[fixture_123456789]', platform:'ios',optIn:true,sessionActive:true,
      language:'de', optedInAt:serverTimestamp(), expiresAt:Timestamp.fromMillis(Date.now()+120000),
    };
    await assertSucceeds(setDoc(reg(a),base));
    for(const tone of ['system','chime','ripple','spark','dawn','pulse','echo','crystal','rex','teddy','biz-bize','cam','ahsap','piyano','damla','kivilcim','esinti','canim','yorunge','fisilti','boncuk'])
      await assertSucceeds(updateDoc(reg(a),{soundPreference:tone}));
    await assertFails(updateDoc(reg(a),{soundPreference:'https://example.test/custom.wav'}));
    await assertFails(updateDoc(reg(a),{soundPreference:'silent'}));
    if (process.env.BIZBIZE_EXPECT_PREVIEW_DISABLED === '1')
      await assertFails(updateDoc(reg(a),{contentPreviewAt:serverTimestamp()}));
    await assertFails(updateDoc(reg(b),{soundPreference:'ripple'}));
    await assertFails(updateDoc(reg(unverified),{soundPreference:'ripple'}));
    await assertFails(getDoc(reg(b)));
    await assertSucceeds(updateDoc(reg(a),{soundPreference:deleteField()}));
    assert.equal((await getDoc(reg(a))).data()?.soundPreference,undefined);
  } finally{await env.cleanup();}
});
