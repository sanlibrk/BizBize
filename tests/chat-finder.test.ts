import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Message } from '../src/types';
import { decodeStarred, findChatMessages, finderEligible } from '../src/lib/chatFinder';

const pair='ABCDEF123456';
const id=(n:number)=>'f0e91db0-bf5a-49e2-8eff-'+String(n).padStart(12,'0');
const msg=(n:number,extra:Partial<Message>={}):Message=>({
  id:id(n),couple_id:pair,author_id:'alice',body:'Seni gördüm',kind:'text',
  created_at:new Date(n*1000).toISOString(),completed_at:null,memory_id:null,...extra,
});

test('Finder searches Turkish text and excludes other pairs, view-once and deleted messages',()=>{
  const messages=[msg(1),msg(2,{couple_id:'123456ABCDEF'}),msg(3,{view_once:true}),
    msg(4,{deleted_at:{seconds:2,nanoseconds:0} as Message['deleted_at']}),msg(5,{kind:'task',body:'Okul çıkışı görüşelim'}),msg(6)];
  assert.equal(finderEligible(messages[2]),false);
  assert.deepEqual(findChatMessages(messages,pair,new Set(),'all','gordum').map(m=>m.id),[id(6),id(1)]);
  assert.deepEqual(findChatMessages(messages,pair,new Set(),'all','cikisi').map(m=>m.id),[id(5)]);
});
test('Starred IDs are deduplicated and filters distinguish links, stickers and photos',()=>{
  const photo={photo_bytes:{} as NonNullable<Message['photo_bytes']>};
  const messages=[msg(1),msg(2,{body:'https://example.com'}),msg(3,{sticker_id:'rt-40'}),msg(4,photo),msg(5,{...photo,photo_sticker:true}),msg(6,{voice_bytes:{} as NonNullable<Message['voice_bytes']>})];
  const starred=new Set(decodeStarred(JSON.stringify([id(2),id(2),'../other',id(5)])));
  assert.equal(starred.size,2);
  assert.deepEqual(findChatMessages(messages,pair,starred,'starred','').map(m=>m.id),[id(5),id(2)]);
  assert.deepEqual(findChatMessages(messages,pair,starred,'link','').map(m=>m.id),[id(2)]);
  assert.deepEqual(findChatMessages(messages,pair,starred,'photo','').map(m=>m.id),[id(4)]);
  assert.deepEqual(findChatMessages(messages,pair,starred,'sticker','').map(m=>m.id),[id(5),id(3)]);
  assert.deepEqual(findChatMessages(messages,pair,starred,'voice','').map(m=>m.id),[id(6)]);
});
