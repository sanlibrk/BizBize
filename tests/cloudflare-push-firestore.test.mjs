import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCloudflareFirestore } from '../services/chat-push/cloudflare-firestore.mjs';

const PROJ='biz-bize-push-pilot-abc1', ENDPOINT='https://firestore.googleapis.com', AUTH='https://identitytoolkit.googleapis.com';
const ROOT='projects/'+PROJ+'/databases/(default)/documents/';
const now=Date.parse('2026-12-10T15:00:00Z');
const date=(n=0)=>new Date(now+n).toISOString();
const pairId='12ABC3DEF456', messageId='01234567-89ab-4cde-8f01-23456789abcd';
const msgPath='sparkPairs/'+pairId+'/messages/'+messageId, devicePath='sparkPushDevices/recipient';
const token='ExpoPushToken[synthetic_test_1234]';
const key='a'.repeat(64), quietKey='b'.repeat(64);
const str=v=>({stringValue:v}), bool=v=>({booleanValue:v}), ts=v=>({timestampValue:v});
const array=(...values)=>({arrayValue:{values}});
const sample=()=>{
  let seq=0, txseq=0;
  const records=new Map(), transactions=new Map(), calls=[], scopes=[];
  const users=new Map([
    ['sender',{localId:'sender',emailVerified:true}],
    ['recipient',{localId:'recipient',emailVerified:true,disabled:false}],
  ]);
  const put=(path,fields,createTime=date(-1000))=>records.set(ROOT+path,
    {name:ROOT+path,fields,createTime,updateTime:'2026-12-10T15:00:00.' + String(++seq).padStart(9,'0')+'Z'});
  put('sparkPairs/'+pairId,{members:array(str('sender'),str('recipient')),status:str('active')});
  put(msgPath,{id:str(messageId),kind:str('text'),author_id:str('sender'),couple_id:str(pairId),
    created_at:str('illegal-for-authority'),push_queued_at:ts(date(-1000)),body:str('synthetic private body')});
  put('sparkUsers/sender',{pair_id:str(pairId)});
  put('sparkUsers/recipient',{pair_id:str(pairId)});
  const device={pair_id:str(pairId),owner:str('recipient'),token:str(token),language:str('tr'),platform:str('ios'),
    optIn:bool(true),sessionActive:bool(true),optedInAt:ts(date(-2000)),expiresAt:ts(date(60_000))};
  put(devicePath,device);
  const errors={};
  const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
  const pick=(fields,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(fields,k)).map(k=>[k,fields[k]]));
  const fetcher=async(url,init)=>{
    const u=new URL(url), body=JSON.parse(init.body);
    calls.push({u,body,init});
    if(u.origin===AUTH){
      assert.equal(u.pathname,'/v1/projects/'+PROJ+'/accounts:lookup');
      assert.equal(u.searchParams.get('fields'),'users(localId,emailVerified,disabled)');
      if(errors.auth)return reply({error:'synthetic auth detail'},403);
      return reply({users:body.localId.filter(v=>users.has(v)).map(v=>users.get(v))});
    }
    assert.equal(u.origin,ENDPOINT);
    assert.ok(u.pathname.startsWith('/v1/'+ROOT.slice(0,-1)+':'));
    const method=u.pathname.split(':').at(-1);
    if(method==='beginTransaction'){
      const transaction='tx'+ ++txseq;
      transactions.set(transaction,{readOnly:!!body.options.readOnly});
      return reply({transaction});
    }
    if(method==='rollback'){transactions.delete(body.transaction);return reply({});}
    if(method==='batchGet'){
      assert.ok(transactions.has(body.transaction));
      assert.ok(!body.mask.fieldPaths.includes('body'));
      if(errors.missingResponse)return reply([]);
      return reply([...body.documents].reverse().map(name=>{
        const found=records.get(name);
        return found ? {found:{...found,fields:pick(found.fields,body.mask.fieldPaths)}} : {missing:name};
      }));
    }
    if(method==='runQuery'){
      const {from,where,select,limit}=body.structuredQuery;
      const keys=select.fields.map(x=>x.fieldPath);
      if(from[0].collectionId==='sparkPushDevices'){
        assert.ok(transactions.has(body.transaction));
        const rows=Array.from(records.values()).filter(x=>x.name.startsWith(ROOT+'sparkPushDevices/') &&
          x.fields.token.stringValue===where.fieldFilter.value.stringValue).slice(0,limit);
        return reply(rows.map(x=>({document:{...x,fields:pick(x.fields,keys)}})));
      }
      assert.equal(from[0].allDescendants,true);
      if(errors.foreign) return reply([{document:{name:'projects/foreign/databases/(default)/documents/'+msgPath,fields:{push_queued_at:ts(date(-1000))}}}]);
      return reply([{document:{...records.get(ROOT+msgPath),fields:pick(records.get(ROOT+msgPath).fields,keys)}}]);
    }
    if(method==='commit'){
      assert.equal(transactions.get(body.transaction)?.readOnly,false);
      assert.equal(body.writes.length,1);
      assert.equal(body.writes[0].update.name,ROOT+'sparkPushInternal/reservations');
      if(errors.commit)return reply({error:'synthetic confidential response'},409);
      const w=body.writes[0], current=records.get(w.update.name);
      assert.deepEqual(w.currentDocument,current ? {updateTime:current.updateTime} : {exists:false});
      put(w.update.name.slice(ROOT.length),w.update.fields);
      transactions.delete(body.transaction);
      if(errors.noCommitAck)return reply({});
      return reply({writeResults:[{updateTime:date()}]});
    }
    throw Error('unexpected: '+method);
  };
  const adapter=makeCloudflareFirestore({projectId:PROJ,fetcher,
    getAccessToken:async requested=>{scopes.push([...requested]);return 'synthetic-token.value'}});
  const event={pairId,messageId};
  const reserve=(e,opts={})=>({ ...event, revision:e.revision, senderId:'sender',recipientId:'recipient',
    now,expiresAt:now+89_000,minIntervalMs:15_000,limitPerMinute:10,eventKey:key,quietKey,...opts });
  return { ...adapter,records,users,put,device,event,calls,reserve,errors,transactions,scopes };
};

test('only a separately scoped pilot is accepted and malformed event IDs cause zero requests',async()=>{
  for(const projectId of ['biz-bize-65c02','other','biz-bize-push-pilot-abcdefghijkl','biz-bize-push-pilot-test/extra']) {
    assert.throws(()=>makeCloudflareFirestore({projectId,getAccessToken:()=>assert.fail()}),/dedicated/);
  }
  const t=sample();
  assert.equal(await t.store.readCanonical({pairId,messageId:'../other'}),null);
  assert.equal(await t.store.reserveIfEligible({}),false);
  assert.equal(t.calls.length,0);
});

test('readPage limits to 12, projects just timestamp, and continues with original precision and project cursor', async()=>{
  const t=sample(), timestamp='2026-12-10T14:59:59.123456789Z';
  const rows=await t.readPage({after:{path:msgPath,timestamp},minTime:now-20_000,limit:999});
  const request=t.calls[0];
  assert.equal(request.body.structuredQuery.limit,12);
  assert.deepEqual(request.body.structuredQuery.select,{fields:[{fieldPath:'push_queued_at'}]});
  assert.deepEqual(request.body.structuredQuery.startAt,{before:false,values:[ts(timestamp),{referenceValue:ROOT+msgPath}]});
  assert.deepEqual(rows,[{path:msgPath,cursor:{path:msgPath,timestamp:date(-1000)}}]);
  assert.equal(request.init.headers.Authorization,'Bearer synthetic-token.value');
  assert.equal(request.init.redirect,'error');
  assert.deepEqual(t.scopes[0],['https://www.googleapis.com/auth/datastore','https://www.googleapis.com/auth/identitytoolkit']);
  await t.readPage({after:{path:msgPath,timestamp},minTime:now,limit:1});
  assert.equal(t.calls[1].body.structuredQuery.startAt,undefined);
});

test('provider cannot substitute another project in a cursor',async()=>{
  const t=sample();t.errors.foreign=true;
  await assert.rejects(t.readPage({minTime:now-10_000,limit:1}),/not confirmed/);
});

test('canonical read omits content and validates actual createTime and both users; reservations atomic and deduplicated', async()=>{
  const t=sample(), e=await t.store.readCanonical(t.event);
  assert.equal(e.senderAccount.enabled,true);
  assert.equal(e.recipientAccount.enabled,true);
  assert.equal(e.message.committedAtMs,now-1000);
  assert.equal(Object.hasOwn(e.message,'body'),false);
  assert.equal(e.device.token,token);
  assert.equal(t.transactions.size,0);
  assert.equal(await t.store.reserveIfEligible(t.reserve(e)),true);
  assert.equal(await t.store.reserveIfEligible(t.reserve(e)),false);
  assert.equal(t.calls.filter(x=>x.u.pathname.endsWith(':commit')).length,1);
  assert.equal(t.transactions.size,0);
});

test('disabled, missing, or unverified accounts cannot reserve a notification',async()=>{
  for(const update of [u=>({...u,disabled:true}), u=>({...u,emailVerified:false}),()=>null]){
    const t=sample(),e=await t.store.readCanonical(t.event);
    const next=update(t.users.get('recipient'));
    if(next)t.users.set('recipient',next);
    else t.users.delete('recipient');
    assert.equal((await t.store.readCanonical(t.event)).recipientAccount.enabled,false);
    assert.equal(await t.store.reserveIfEligible(t.reserve(e)),false);
    assert.equal(t.calls.filter(x=>x.u.pathname.endsWith(':commit')).length,0);
  }
});

test('concurrent revocation at the same millisecond but new revision vetoes reservation',async()=>{
  const t=sample(),e=await t.store.readCanonical(t.event);
  t.put(devicePath,{...t.device,sessionActive:bool(false)});
  assert.equal(await t.store.reserveIfEligible(t.reserve(e)),false);
  assert.equal(t.calls.filter(x=>x.u.pathname.endsWith(':commit')).length,0);
});

test('a stale account/pair, either block direction and a shared token all fail closed',async()=>{
  for(const [path,fields] of [
    ['sparkPushDevices/another', {token:str(token)}],
    ['sparkBlocks/sender/accounts/recipient',{}],
    ['sparkBlocks/recipient/accounts/sender',{}],
    ['sparkUsers/recipient',{pair_id:str('ABCDEF123456')}],
    ['sparkPairs/'+pairId,{status:str('closed')}],
  ]){
    const t=sample(),e=await t.store.readCanonical(t.event);
    t.put(path,fields);
    assert.equal(await t.store.reserveIfEligible(t.reserve(e)),false);
  }
});

test('rate and day reserves remain private, an unacknowledged commit fails closed and omits provider detail',async()=>{
  const t=sample(),e=await t.store.readCanonical(t.event);
  assert.equal(await t.store.reserveIfEligible(t.reserve(e)),true);
  assert.equal(await t.store.reserveIfEligible(t.reserve(e,{eventKey:'c'.repeat(64)})),false);
  t.put('sparkPushInternal/reservations',{day:str('2026-12-10'),dayTotal:{integerValue:'250'},recent:array()});
  assert.equal(await t.store.reserveIfEligible(t.reserve(e,{eventKey:'c'.repeat(64),quietKey:'d'.repeat(64)})),false);
  const b=sample(), target=await b.store.readCanonical(b.event);
  b.errors.commit=true;
  await assert.rejects(b.store.reserveIfEligible(b.reserve(target)),/^Error: Firebase pilot request was not confirmed\.$/);
  assert.equal(b.transactions.size,0);
});

test('credential/response failures do not produce a trusted decision',async()=>{
  const t=sample(); t.errors.auth=true;
  await assert.rejects(t.store.readCanonical(t.event),/not confirmed/);
  assert.equal(t.transactions.size,0);
  t.errors.auth=false; t.errors.missingResponse=true;
  await assert.rejects(t.store.readCanonical(t.event),/not confirmed/);
  assert.equal(t.transactions.size,0);
});

test('HTTP 200 with no matching commit acknowledgement does not authorize delivery',async()=>{
  const t=sample(), e=await t.store.readCanonical(t.event);
  t.errors.noCommitAck=true;
  await assert.rejects(t.store.reserveIfEligible(t.reserve(e)),/not confirmed/);
  t.errors.noCommitAck=false;
  // The write may actually have executed, so a repeat is deduped anyway.
  assert.equal(await t.store.reserveIfEligible(t.reserve(e)),false);
});
