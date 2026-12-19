import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import test from 'node:test';
import {deleteApp, initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';

const run=promisify(execFile);
const scope={...process.env,BIZBIZE_VIEW_ONCE_EXPIRY_TARGET:'emulator',BIZBIZE_VIEW_ONCE_EXPIRY_PROJECT:'demo-biz-expiry'};
const cli=new URL('./run-view-once-expiry.mjs',import.meta.url);
const invoke=(env=scope)=>run(process.execPath,[decodeURIComponent(cli.pathname)],{env,timeout:30000});

test('rejects live activation when the emulator is configured or the live opt-in is absent', async()=>{
  await assert.rejects(invoke({...scope,BIZBIZE_VIEW_ONCE_EXPIRY_TARGET:'production',BIZBIZE_VIEW_ONCE_EXPIRY_PROJECT:'live-project'}),{code:2});
  const plain={...scope,BIZBIZE_VIEW_ONCE_EXPIRY_TARGET:'production',BIZBIZE_VIEW_ONCE_EXPIRY_PROJECT:'live-project'};
  delete plain.FIRESTORE_EMULATOR_HOST;
  delete plain.BIZBIZE_VIEW_ONCE_EXPIRY_ENABLED;
  await assert.rejects(invoke(plain),{code:2});
});

test('manual and scheduled entrypoint deletes expired media only, across pages, and is repeatable', async()=>{
  assert.match(scope.FIRESTORE_EMULATOR_HOST??'', /^(127\.0\.0\.1|localhost):\d+$/);
  const app=initializeApp({projectId:scope.BIZBIZE_VIEW_ONCE_EXPIRY_PROJECT});
  const db=getFirestore(app);
  try {
    const pair=db.doc('sparkPairs/ABCDEF123456');
    const payload=id=>pair.collection('viewOncePayloads').doc(id);
    const message=id=>pair.collection('messages').doc(id);
    const batch=db.batch();
    const realNow=Date.now();
    for (let i=0;i<19;i++) {
      batch.set(payload('expired-'+i),{expiresAt:realNow-10000,bytes:Buffer.from([1]),author:'sender'});
      batch.set(message('expired-'+i),{view_once:true,author_id:'sender'});
    }
    batch.set(payload('fresh'),{expiresAt:realNow+3600000,bytes:Buffer.from([1]),author:'sender'});
    batch.set(message('fresh'),{view_once:true,author_id:'sender'});
    batch.set(message('text'),{body:'This unrelated message must stay intact'});
    await batch.commit();
    assert.deepEqual(JSON.parse((await invoke()).stdout),{scanned:16,removed:16,backlogPossible:true});
    assert.deepEqual(JSON.parse((await invoke()).stdout),{scanned:3,removed:3,backlogPossible:false});
    assert.deepEqual(JSON.parse((await invoke()).stdout),{scanned:0,removed:0,backlogPossible:false});
    for (let i=0;i<19;i++) {
      assert.equal((await payload('expired-'+i).get()).exists,false);
      assert.equal((await message('expired-'+i).get()).get('view_once_expired'),true);
    }
    assert.equal((await payload('fresh').get()).exists,true);
    assert.equal((await message('fresh').get()).get('view_once_expired'),undefined);
    assert.equal((await message('text').get()).get('body'),'This unrelated message must stay intact');
  } finally {
    await deleteApp(app);
  }
});
