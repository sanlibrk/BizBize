import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, Timestamp, collection, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { canEditOwnChatMessage, canDeleteOwnChatMessageForEveryone, copyableChatText, decodeLocallyHiddenMessages, CHAT_DELETED_BODY, CHAT_EDIT_WINDOW_MS } from '../src/lib/chatMessageMutation';

test('Edit affordance rejects untrusted timestamps, non-text, deletion, another author and one millisecond past window',()=>{
  const now=1800000000000, base={kind:'text',author_id:'a',body:'hello'};
  const at=(elapsed:number)=>({ ...base,server_created_at:Timestamp.fromMillis(now-elapsed) });
  assert.equal(canEditOwnChatMessage(at(CHAT_EDIT_WINDOW_MS),'a',now),true);
  assert.equal(canEditOwnChatMessage(at(CHAT_EDIT_WINDOW_MS+1),'a',now),false);
  assert.equal(canDeleteOwnChatMessageForEveryone(at(CHAT_EDIT_WINDOW_MS),'a',now),true);
  assert.equal(canDeleteOwnChatMessageForEveryone(at(CHAT_EDIT_WINDOW_MS+1),'a',now),false);
  assert.equal(canDeleteOwnChatMessageForEveryone({...at(10),view_once:true},'a',now),false);
  assert.equal(canEditOwnChatMessage(at(-1),'a',now),false);
  assert.equal(canEditOwnChatMessage({...base,created_at:new Date(now).toISOString()} as typeof base,'a',now),false);
  assert.equal(canEditOwnChatMessage({...base,push_queued_at:Timestamp.fromMillis(now)},'a',now),true);
  assert.equal(canEditOwnChatMessage(at(0),'b',now),false);
  assert.equal(canEditOwnChatMessage({...at(0),sticker_id:'rex-laugh'},'a',now),false);
  assert.equal(canEditOwnChatMessage({...at(0),view_once:true},'a',now),false);
  assert.equal(canEditOwnChatMessage({...at(0),deleted_at:Timestamp.fromMillis(now)},'a',now),false);
});

test('Spark enforces server-time edits, same-owner safe tombstones and retained quote compatibility',{skip:!process.env.FIRESTORE_EMULATOR_HOST,timeout:45000},async()=>{
  const env=await initializeTestEnvironment({projectId:'demo-biz-mutation',firestore:{rules:await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/firestore.spark.rules','utf8')}});
  const a=env.authenticatedContext('a',{email_verified:true}).firestore(), b=env.authenticatedContext('b',{email_verified:true}).firestore();
  const unverified=env.authenticatedContext('a',{email_verified:false}).firestore();
  const pid='ABCDABCD9944';
  const ref=(db:typeof a,id:string)=>doc(db,'sparkPairs',pid,'messages',id);
  const when=new Date().toISOString();
  const initial=(id:string)=>({id,couple_id:pid,author_id:'a',kind:'text',body:'first',created_at:when,completed_at:null,memory_id:null});
  const edit=(body='edited')=>({body,edited_at:serverTimestamp()});
  const deleted=(id:string,extra:Record<string,unknown>={})=>({...initial(id),body:CHAT_DELETED_BODY,deleted_at:serverTimestamp(),...extra});
  try {
    await env.withSecurityRulesDisabled(async ctx=>{
      const db=ctx.firestore();
      await setDoc(doc(db,'sparkPairs',pid),{members:['a','b'],status:'active'});
      await setDoc(doc(db,'sparkUsers','a'),{pair_id:pid});
      await setDoc(doc(db,'sparkUsers','b'),{pair_id:pid});
      await setDoc(ref(db,'expired'),{...initial('expired'), server_created_at:Timestamp.fromMillis(Date.now()-CHAT_EDIT_WINDOW_MS-60000)});
      await setDoc(ref(db,'once'),{...initial('once'),server_created_at:Timestamp.now(),view_once:true});
      await setDoc(ref(db,'legacy-queued'),{...initial('legacy-queued'),push_queued_at:Timestamp.now()});
    });
    await assertFails(setDoc(ref(a,'forged'),{...initial('forged'),server_created_at:Timestamp.fromMillis(1)}));
    await assertSucceeds(setDoc(ref(a,'fresh'),{...initial('fresh'),server_created_at:serverTimestamp()}));
    await assertSucceeds(setDoc(ref(a,'legacy'),initial('legacy')));
    await assertSucceeds(setDoc(ref(a,'photo'),{...initial('photo'),body:'Fotoğraf',photo_width:20,photo_height:20, photo_bytes:Bytes.fromUint8Array(new Uint8Array(24)),reply_to:'fresh',server_created_at:serverTimestamp()}));
    await assertFails(updateDoc(ref(a,'expired'),edit()));
    await assertFails(updateDoc(ref(a,'legacy'),edit()));
    await assertSucceeds(updateDoc(ref(a,'legacy-queued'),edit()));
    await assertFails(updateDoc(ref(b,'fresh'),edit()));
    await assertFails(updateDoc(ref(unverified,'fresh'),edit()));
    await assertFails(updateDoc(ref(a,'fresh'),{...edit(),author_id:'b'}));
    await assertFails(updateDoc(ref(a,'fresh'),{...edit(),edited_at:Timestamp.fromMillis(1)}));
    await assertFails(updateDoc(ref(a,'fresh'),edit(' \t ')));
    await assertSucceeds(updateDoc(ref(a,'fresh'),edit()));
    assert.equal((await assertSucceeds(getDoc(ref(b,'fresh')))).data()?.body,'edited');
    await assertFails(updateDoc(ref(a,'photo'),edit()));
    const photo=(await getDoc(ref(a,'photo'))).data()!;
    const stamp={server_created_at:photo.server_created_at};
    await assertFails(setDoc(ref(b,'photo'),deleted('photo',stamp)));
    await assertFails(setDoc(ref(a,'photo'),deleted('photo',{...stamp,photo_width:20})));
    await assertFails(setDoc(ref(a,'photo'),deleted('photo',{...stamp,created_at:new Date(Date.parse(when)-1000).toISOString()})));
    await assertFails(setDoc(ref(a,'photo'),deleted('photo')));
    await assertSucceeds(setDoc(ref(a,'photo'),deleted('photo',stamp)));
    const row=(await assertSucceeds(getDoc(ref(b,'photo')))).data();
    assert.equal(row?.body,CHAT_DELETED_BODY);
    for(const field of ['photo_bytes','photo_width','reply_to','sticker_id','voice_bytes','edited_at']) assert.ok(row && !(field in row));
    await assertFails(updateDoc(ref(a,'photo'),edit()));
    await assertFails(setDoc(ref(a,'photo'),deleted('photo')));
    const expired=(await getDoc(ref(a,'expired'))).data()!;
    await assertFails(setDoc(ref(a,'expired'),deleted('expired',{server_created_at:expired.server_created_at})));
    await assertFails(setDoc(ref(a,'legacy'),deleted('legacy')));
    const once=(await getDoc(ref(a,'once'))).data()!;
    await assertFails(setDoc(ref(a,'once'),deleted('once',{server_created_at:once.server_created_at})));
    await assertSucceeds(getDocs(collection(b,'sparkPairs',pid,'messages')));
    await env.withSecurityRulesDisabled(async ctx=>setDoc(doc(ctx.firestore(),'sparkUsers','b'),{pair_id:'ABCDEF123456'}));
    await assertFails(updateDoc(ref(a,'fresh'),edit('second')));
    await assertFails(setDoc(ref(a,'legacy'),deleted('legacy')));
  } finally { await env.cleanup(); }
});

test('Copy accepts actual text only and never attachment labels; local hide IDs reject invalid input',()=>{
  const text={kind:'text',body:'  hello 🐻  '};
  assert.equal(copyableChatText(text),text.body);
  assert.equal(copyableChatText({kind:'text',body:'   '}),undefined);
  for(const key of ['sticker_id','photo_sticker','photo_bytes','voice_bytes','view_once','view_once_photo','photo_view_once','view_once_state'])
    assert.equal(copyableChatText({...text,[key]:true}),undefined);
  assert.equal(copyableChatText({...text,deleted_at:Timestamp.now()}),undefined);
  assert.equal(copyableChatText({...text,kind:'task'}),undefined);
  assert.deepEqual(decodeLocallyHiddenMessages(JSON.stringify(['foo','bar','foo','../bad',5,null])),['foo','bar']);
  assert.deepEqual(decodeLocallyHiddenMessages('invalid'),[]);
});
