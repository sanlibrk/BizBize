import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {assertFails, initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {collection, doc, writeBatch} from 'firebase/firestore';
import {readSparkReplyWindow} from '../src/lib/sparkReplyWindow';

test('an older quote loads a bounded, ordered window in its own pair only', {skip:!process.env.FIRESTORE_EMULATOR_HOST, timeout:45000}, async () => {
  const env = await initializeTestEnvironment({projectId:'demo-biz-reply-window', firestore:{
    rules: await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/firestore.spark.rules','utf8'),
  }});
  const pair = 'ABCDABCD9944';
  const messages = (db: ReturnType<ReturnType<typeof env.authenticatedContext>['firestore']>) => collection(db,'sparkPairs',pair,'messages');
  const mid = (n:number) => 'message-' + String(n).padStart(3,'0');
  try {
    await env.withSecurityRulesDisabled(async context => {
      const admin = context.firestore();
      const batch = writeBatch(admin);
      batch.set(doc(admin,'sparkPairs',pair),{members:['a','b'],status:'active'});
      for (const uid of ['a','b']) batch.set(doc(admin,'sparkUsers',uid),{pair_id:pair});
      for (let n=0; n<160; n++) {
        batch.set(doc(messages(admin),mid(n)), {
          id:mid(n),couple_id:pair,author_id:'a',kind:'text',body:'Sample',
          created_at:new Date(1750000000000+Math.floor(n/2)*1000).toISOString(),...(n===22?{view_once:true}:{}),
        });
      }
      await batch.commit();
    });
    const member = env.authenticatedContext('b',{email_verified:true}).firestore();
    const outsider = env.authenticatedContext('c',{email_verified:true}).firestore();
    const result = await readSparkReplyWindow(messages(member),pair,mid(21));
    assert.deepEqual(result.map(row=>row.id),Array.from({length:33},(_,i)=>i+5).filter(n=>n!==22).map(mid));
    assert.deepEqual(await readSparkReplyWindow(messages(member),pair,mid(22)),[]);
    assert.deepEqual(await readSparkReplyWindow(messages(member),pair,mid(999)),[]);
    assert.deepEqual(await readSparkReplyWindow(messages(member),'OTHERPAIR001',mid(21)),[]);
    await assertFails(readSparkReplyWindow(messages(outsider),pair,mid(21)));
  } finally { await env.cleanup(); }
});
