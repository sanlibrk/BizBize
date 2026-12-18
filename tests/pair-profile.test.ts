import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDocFromServer, serverTimestamp, setDoc, updateDoc, writeBatch, Timestamp } from 'firebase/firestore';
import { profileLabel } from '../src/lib/chatDisplayName';
import { sanitizeProfileJpeg } from '../src/lib/profilePhoto';

test('avatar JPEG re-encoding strips metadata blocks and rejects non-JPEG', () => {
  const bytes = [255,216,255,225,0,6,69,88,73,70,255,254,0,5,71,80,83,255,218,0,2,1,2,255,217];
  const clean = sanitizeProfileJpeg(Buffer.from(bytes).toString('base64'));
  assert.deepEqual([...Buffer.from(clean, 'base64')], [255,216,255,218,0,2,1,2,255,217]);
  assert.throws(() => sanitizeProfileJpeg(Buffer.from('hello').toString('base64')));
});
test('profile names fall back cleanly and a partner nickname never changes your own label', () => {
  const names={alice:'Alice',bob:'Bob'};
  assert.equal(profileLabel('alice','alice',names,'B','Sen'),'Alice');
  assert.equal(profileLabel('bob','alice',names,'','Partnerin'),'Bob');
  assert.equal(profileLabel('bob','alice',names,'  B  ','Partnerin'),'B');
  assert.equal(profileLabel('bob','alice',{},'','Partnerin'),'Partnerin');
});
test('profile writes are owner-only; pairs see photos only while linked; changing pair or deleting removes it', { skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 45000 }, async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-biz-profile', firestore: { rules: await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/firestore.spark.rules','utf8') } });
  try {
    const db = (uid: string) => env.authenticatedContext(uid, { email_verified: true }).firestore();
    const pid = 'ABCD1234ABCD', next = 'BCDA1234BCDA';
    const a = db('alice'), b = db('bob'), stranger = db('third');
    const person = (client: typeof a, uid = 'alice') => doc(client, 'sparkUsers', uid);
    const pair = (client: typeof a, id = pid) => doc(client, 'sparkPairs', id);
    await env.withSecurityRulesDisabled(async c => {
      const admin = c.firestore();
      await setDoc(pair(admin), { members:['alice','bob'], status:'active' });
      await setDoc(person(admin), { pair_id:pid });
      await setDoc(person(admin,'bob'), { pair_id:pid });
    });
    const media = { avatar:{ kind:'photo', jpeg:'/9j/2Q==' }, avatar_updated_at:serverTimestamp() };
    await assertFails(updateDoc(person(b),media));
    await assertFails(updateDoc(person(a),{...media, avatar:{kind:'photo',jpeg:'https://example.invalid'}}));
    await assertFails(updateDoc(person(a),{...media, avatar:{kind:'photo',jpeg:'/9j/'+'a'.repeat(54000)}}));
    await assertSucceeds(updateDoc(person(a),media));
    assert.equal((await assertSucceeds(getDocFromServer(person(b)))).data()?.avatar.kind,'photo');
    await assertFails(getDocFromServer(person(stranger)));
    const name = { display_name: 'Deniz', display_name_updated_at: serverTimestamp() };
    await assertFails(updateDoc(person(b),name));
    await assertFails(updateDoc(person(a),{...name, display_name: 'a'.repeat(41)}));
    await assertSucceeds(updateDoc(person(a),name));
    await assertFails(updateDoc(person(a),{ ...name, partner_nickname:'Device only' }));
    await env.withSecurityRulesDisabled(async context=>{
      const admin=context.firestore();
      const block=doc(admin,'sparkBlocks','bob','accounts','alice');
      await setDoc(block,{pair_id:pid});
    });
    await assertFails(getDocFromServer(person(b)));
    await env.withSecurityRulesDisabled(async context=>{
      await deleteDoc(doc(context.firestore(),'sparkBlocks','bob','accounts','alice'));
    });
    assert.equal((await getDocFromServer(person(b))).data()?.display_name,'Deniz');
    await assertFails(getDocFromServer(person(stranger)));
    await assertSucceeds(updateDoc(person(a),{avatar:{kind:'Teddy'},avatar_updated_at:serverTimestamp()}));
    assert.deepEqual((await getDocFromServer(person(b))).data()?.avatar,{kind:'Teddy'});
    await assertSucceeds(updateDoc(person(a),media));
    await assertSucceeds(updateDoc(pair(b),{status:'closed'}));
    await assertFails(getDocFromServer(person(b)));
    await assertFails(updateDoc(person(a),media));
    await assertFails(updateDoc(person(a),name));
    const batch = writeBatch(a);
    batch.set(pair(a,next),{members:['alice'],status:'pending',created_at:serverTimestamp(),expires_at:Timestamp.fromMillis(Date.now()+1000000)});
    batch.set(person(a),{pair_id:next}); await assertSucceeds(batch.commit());
    assert.deepEqual((await getDocFromServer(person(a))).data(),{pair_id:next});
    await assertSucceeds(updateDoc(pair(a,next),{status:'closed'}));
    await assertSucceeds(deleteDoc(person(a)));
  } finally { await env.cleanup(); }
});
