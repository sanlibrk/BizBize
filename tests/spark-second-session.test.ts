import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDocFromServer, onSnapshot, orderBy, query, limit, setDoc, serverTimestamp, Timestamp, writeBatch } from 'firebase/firestore';
test('Two independent same-UID clients open the existing pair with no invite and exchange live messages', {skip: !process.env.FIRESTORE_EMULATOR_HOST,timeout:30000}, async()=>{
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:/);
  const env=await initializeTestEnvironment({projectId:'demo-biz-second-session',firestore:{rules:await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/firestore.spark.rules','utf8')}});
  try {
    const phone=env.authenticatedContext('alice',{email_verified:true}).firestore();
    const partner=env.authenticatedContext('bob',{email_verified:true}).firestore();
    const pid='ABCD9876EF01';
    const pair=(db:typeof phone)=>doc(db,'sparkPairs',pid);
    const create=writeBatch(phone);
    create.set(pair(phone),{members:['alice'],status:'pending',created_at:serverTimestamp(),expires_at:Timestamp.fromMillis(Date.now()+600000)});
    create.set(doc(phone,'sparkUsers','alice'),{pair_id:pid});
    await create.commit();
    const join=writeBatch(partner);
    join.update(pair(partner),{members:['alice','bob'],status:'active'});
    join.set(doc(partner,'sparkUsers','bob'),{pair_id:pid});
    await join.commit();
    const tablet=env.authenticatedContext('alice',{email_verified:true}).firestore();
    assert.notEqual(tablet.app.name,phone.app.name);
    const secondProfile=await getDocFromServer(doc(tablet,'sparkUsers','alice'));
    assert.equal(secondProfile.data()?.pair_id,pid);
    const existing=await getDocFromServer(pair(tablet));
    assert.equal(existing.data()?.status,'active');
    assert.deepEqual(existing.data()?.members,['alice','bob']);
    const seen=(db:typeof phone, id:string, body:string)=>new Promise<void>((resolve,reject)=>{
      const q=query(collection(pair(db),'messages'),orderBy('created_at','desc'),limit(120));
      const stop=onSnapshot(q,s=>{
        if (!s.metadata.fromCache && s.docs.some(d=>d.id===id && d.data().body===body)) {
          clearTimeout(timer);stop();resolve();
        }
      },e=>{clearTimeout(timer);reject(e)});
      const timer=setTimeout(()=>{stop();reject(new Error('Missing live message '+id));},8000);
    });
    const send=(db:typeof phone,id:string,author:string,body:string)=>setDoc(doc(pair(db),'messages',id),{
      id,couple_id:pid,author_id:author,kind:'text',body,completed_at:null,memory_id:null,created_at:new Date().toISOString()
    });
    await Promise.all([seen(tablet,'phone-msg','From phone'),seen(partner,'phone-msg','From phone'),send(phone,'phone-msg','alice','From phone')]);
    await Promise.all([seen(phone,'tablet-msg','From tablet'),seen(partner,'tablet-msg','From tablet'),send(tablet,'tablet-msg','alice','From tablet')]);
    await Promise.all([seen(phone,'partner-msg','From partner'),seen(tablet,'partner-msg','From partner'),send(partner,'partner-msg','bob','From partner')]);
  } finally {await env.cleanup();}
});
