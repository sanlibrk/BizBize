import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { chatSticker, chatStickers, findStickers, groupOfficialStickers, messageSticker, rememberSticker, stickerCategory, stickerHasText, stickerLabel } from '../src/lib/chatStickers';

test('Built-in stickers have stable IDs, translations and readable legacy fallbacks', async () => {
  const rules = await readFile('firebase/firestore.spark.rules', 'utf8');
  const pattern = rules.match(/d\.sticker_id\.matches\('([^']+)'\)/)?.[1];
  assert.ok(pattern);
  const rule = new RegExp(pattern);
  const approved: {id:string;sha256:string}[] = JSON.parse(await readFile('tests/fixtures/rex-teddy-333.json', 'utf8'));
  assert.equal(chatStickers.length, 333);
  assert.equal(approved.length, 333);
  assert.deepEqual(chatStickers.map(s=>s.id), approved.map(s=>s.id));
  assert.deepEqual(chatStickers.map(s=>s.id), Array.from({length:333}, (_, i)=>'rt-'+String(i+1).padStart(2,'0')));
  assert.equal(chatStickers.filter(stickerHasText).length,109);
  assert.equal(stickerCategory(chatSticker('rt-276')!),'trip');
  assert.deepEqual(findStickers('rt-333').map(s=>s.id),['rt-333']);
  assert.equal(chatSticker('rt-334'), undefined);
  assert.equal(rule.test('rt-334'), false);
  assert.equal(new Set(chatStickers.map(s => s.id)).size, 333);
  assert.deepEqual((await readdir('assets/chat-stickers')).sort(),chatStickers.map(sticker=>sticker.id+'.png').sort());
  for (const [index, sticker] of chatStickers.entries()) {
    assert.equal(chatSticker(sticker.id), sticker);
    assert.equal(messageSticker({kind:'text', sticker_id:sticker.id}), sticker);
    assert.equal(messageSticker({kind:'task', sticker_id:sticker.id}), undefined);
    assert.ok(rule.test(sticker.id));
    assert.match(sticker.id,/^rt-\d{2,3}$/);
    const png=await readFile('assets/chat-stickers/'+sticker.id+'.png');
    assert.ok(png.length>0 && png.length<=160_000);
    assert.equal(createHash('sha256').update(png).digest('hex'), approved[index].sha256, sticker.id);
    assert.equal(png.readUInt32BE(16),320);
    assert.equal(png.readUInt32BE(20),320);

    for (const language of ['tr','en','de']) assert.match(stickerLabel(sticker,language), /^(Rex|Teddy).* · .+/);
  }
  assert.ok(chatSticker('rex-laugh'));
  assert.ok(chatSticker('duo-hug'));
  assert.equal(chatSticker('rt-00'), undefined);
  assert.equal(messageSticker({kind:'text', sticker_id:'unknown-id'}), undefined);
  assert.equal(messageSticker({kind:'text'}), undefined);
  const previous = chatStickers.slice(0,15).map(s => s.id);
  assert.deepEqual(rememberSticker(previous, previous[2]), [previous[2], ...previous.filter((_,i) => i !== 2)].slice(0,12));
  assert.equal(chatSticker('__proto__'), undefined);
});

test('Sticker writes preserve pair privacy, replies and old text compatibility', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST, timeout: 45000,
}, async () => {
  const env = await initializeTestEnvironment({ projectId:'demo-biz-stickers', firestore:{
    rules: await readFile(process.env.BIZBIZE_TASK_RULES_CANDIDATE ?? 'firebase/firestore.spark.rules','utf8'),
  } });
  try {
    const pid = 'ABCDEF123456';
    const a=env.authenticatedContext('a',{email_verified:true}).firestore();
    const b=env.authenticatedContext('b',{email_verified:true}).firestore();
    const outsider=env.authenticatedContext('c',{email_verified:true}).firestore();
    const ref=(db:typeof a,id:string)=>doc(db,'sparkPairs',pid,'messages',id);
    await env.withSecurityRulesDisabled(async ctx=>{
      const db=ctx.firestore();
      await setDoc(doc(db,'sparkPairs',pid),{members:['a','b'],status:'active'});
      await setDoc(doc(db,'sparkUsers','a'),{pair_id:pid});
      await setDoc(doc(db,'sparkUsers','b'),{pair_id:pid});
    });
    const message=(id:string,author_id='a')=>({id,author_id,couple_id:pid,kind:'text',body:'Rex · Kahkaha',
      completed_at:null,memory_id:null,created_at:new Date().toISOString()});
    await assertSucceeds(setDoc(ref(a,'text'),{...message('text'),body:'Merhaba'}));
    await assertSucceeds(setDoc(ref(a,'sticker'),{...message('sticker'),sticker_id:'rex-laugh',reply_to:'text'}));
    assert.equal((await assertSucceeds(getDoc(ref(b,'sticker')))).data()?.body,'Rex · Kahkaha');
    await assertSucceeds(setDoc(ref(b,'back'),{...message('back','b'),body:'Teddy · Sarılalım',sticker_id:'duo-hug',reply_to:'sticker'}));
    for (const id of ['rt-01', 'rt-99', 'rt-100', 'rt-333']) {
      const sticker = chatSticker(id)!;
      await assertSucceeds(setDoc(ref(a,id),{...message(id),body:stickerLabel(sticker,'tr'),
        sticker_id:id,server_created_at:serverTimestamp()}));
      assert.equal((await assertSucceeds(getDoc(ref(b,id)))).data()?.sticker_id,id);
    }
    await assertFails(setDoc(ref(a,'unknown-release-sticker'),{...message('unknown-release-sticker'),sticker_id:'rt-334'}));
    await assertFails(getDoc(ref(outsider,'sticker')));
    await assertFails(setDoc(ref(outsider,'outside'),{...message('outside','c'),sticker_id:'duo-hug'}));
    await assertFails(setDoc(ref(b,'spoof'),{...message('spoof'),sticker_id:'duo-hug'}));
    await assertFails(setDoc(ref(a,'unknown'),{...message('unknown'),sticker_id:'rex-unknown'}));
    await assertFails(setDoc(ref(a,'task'),{...message('task'),kind:'task',sticker_id:'teddy-pout'}));
    await assertFails(updateDoc(ref(b,'sticker'),{sticker_id:'duo-hug'}));
    await env.withSecurityRulesDisabled(async ctx=>{
      await setDoc(doc(ctx.firestore(),'sparkBlocks','b','accounts','a'),{});
    });
    await assertFails(setDoc(ref(a,'blocked'),{...message('blocked'),sticker_id:'rt-01'}));
    await assertFails(setDoc(ref(b,'blocker'),{...message('blocker','b'),sticker_id:'rt-01'}));
  } finally { await env.cleanup(); }
});

test('Sticker search understands character, Turkish descriptions, written text, and accents', () => {
  assert.ok(findStickers('trip atan Teddy').some(s=>s.character==='duo' && stickerCategory(s)==='trip'));
  assert.ok(findStickers('trip atan Teddy').every(s=>s.character!=='rex'));
  assert.ok(findStickers('öpücük gönderen Rex').some(s=>s.character==='rex'));
  assert.ok(findStickers('opucuk gonderen rex').length > 0);
  assert.ok(findStickers('sarılmak serbest').some(s=>s.id==='rt-332'));
  assert.ok(findStickers('Rex', 'teddy').length === 0);
  assert.ok(findStickers('teddy', 'teddy').length > 0);
  assert.ok(findStickers('teddy', 'teddy').every(s=>s.character==='teddy'));
  assert.deepEqual(findStickers('böylebirçıkartmayok'), []);
});

test('Every official sticker is reachable in exactly one named shelf and its category', () => {
  const sections=groupOfficialStickers(chatStickers,0);
  assert.equal(sections.length,17);
  const all=sections.flatMap(section=>section.stickers.map(sticker=>sticker.id));
  assert.equal(all.length,333);
  assert.deepEqual(new Set(all),new Set(chatStickers.map(sticker=>sticker.id)));
  assert.ok(sections.every(section=>section.stickers.length<=40 && !section.label.includes('Diğer')));
  for (const section of sections) assert.equal(new Set(section.stickers.map(stickerCategory)).size,1);
  assert.equal(stickerCategory(chatSticker('rt-234')!),'sad');
  assert.equal(stickerCategory(chatSticker('rt-292')!),'daily');
  assert.ok(findStickers('özlem ve kavuşma').some(sticker=>sticker.id==='rt-234'));
  assert.equal(groupOfficialStickers(chatStickers.filter(stickerHasText),0)
    .reduce((total,section)=>total+section.stickers.length,0),109);
});
