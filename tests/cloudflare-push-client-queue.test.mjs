import test from 'node:test';
import assert from 'node:assert/strict';
import {makeClientQueue} from '../services/chat-push/cloudflare-client-queue.mjs';
const projectId='biz-bize-push-pilot-6r2k9', root='projects/'+projectId+'/databases/(default)/documents';
const mid='07654321-1234-4321-abcd-123456789101', pairId='ABCDEF012345';
const sender='sender_test_uid', recipient='recipient_test_uid';
const now=1796898000000, stamp=new Date(now-1500).toISOString();
const str=stringValue=>({stringValue}), time=t=>({timestampValue:new Date(t).toISOString()});
const event={name:root+'/pushPilotQueue/'+mid,fields:{pair_id:str(pairId),sender:str(sender),recipient:str(recipient),queued_at:{timestampValue:stamp}}};
const dev={fields:{owner:str(recipient),pair_id:str(pairId),token:str('ExpoPushToken[123456789ABC]'),language:str('de'),optedInAt:time(now-3000),expiresAt:time(now+120000)}};

function fake({eventStatus=200,claimStatus=200,deviceStatus=200,noSecondEvent=false,optedLate=false,sound}={}){
  const calls=[], sent=[], store=new Map();
  let claimed=false, reads=0;
  const gateway=makeClientQueue({projectId,getIdToken:async()=>'fake',now:()=>now,transport:{send:async payload=>void sent.push(payload)},
    storage:{get:async k=>store.get(k),put:async(k,v)=>void store.set(k,v)},fetcher:async(url,options)=>{
      const {pathname,origin}=new URL(url);
      assert.equal(origin,'https://firestore.googleapis.com');
      assert.equal(options.headers.Authorization,'Bearer fake');
      calls.push(pathname);
      const body=options.body?JSON.parse(options.body):null;
      if(pathname.endsWith(':runQuery')){
        assert.deepEqual(body.structuredQuery.from,[{collectionId:'pushPilotQueue'}]);
        assert.ok(body.structuredQuery.limit<=2);
        return Response.json([{document:event}]);
      }
      if(pathname.endsWith('/pushPilotQueue/'+mid)){
        return Response.json(event,{status:++reads===2&&noSecondEvent?403:eventStatus});
      }
      if(pathname.endsWith(':commit')){
        assert.deepEqual(body.writes[0].currentDocument,{exists:false});
        assert.equal(body.writes[0].update.name,root+'/pushPilotDispatch/'+mid);
        const status=claimed?409:claimStatus;
        claimed=true;
        return Response.json({writeResults:[{}]},{status});
      }
      if(pathname.endsWith('/sparkPushDevices/'+recipient)){
        if(optedLate)return Response.json({fields:{...dev.fields,optedInAt:time(now)}},{status:deviceStatus});
        return Response.json(sound === undefined ? dev : {fields:{...dev.fields,soundPreference:str(sound)}},{status:deviceStatus});
      }
      throw Error('Path beyond the queue scope');
    }
  });
  return {gateway,calls,sent};
}
test('queries only metadata, reserves once and sends no chat text, identifiers or links',async()=>{
  const {gateway,calls,sent}=fake();
  const rows=await gateway.readPage({minTime:now-70000,limit:2});
  assert.equal(rows[0].path,'sparkPairs/'+pairId+'/messages/'+mid);
  assert.equal(await gateway.send({pairId,messageId:mid}),'accepted-by-transport');
  assert.equal(await gateway.send({pairId,messageId:mid}),'skipped');
  assert.equal(sent.length,1);
  assert.equal(sent[0].body,'Du hast eine neue Nachricht.');
  assert.deepEqual(sent[0].data,{type:'chat-message'});
  assert.ok(calls.every(path=>!/(sparkUsers|sparkPairs|notes|locations)/.test(path)));
});
test('fails closed after revoked pair, duplicate claim, device denial or consent after the message',async()=>{
  for(const opts of [{eventStatus:403},{claimStatus:409},{deviceStatus:403},{noSecondEvent:true},{optedLate:true}]){
    const {gateway,sent}=fake(opts);
    assert.equal(await gateway.send({pairId,messageId:mid}),'skipped');
    assert.deepEqual(sent,[]);
  }
});
test('background push includes only a recipient-selected allowlisted sound and no content', async()=>{
  for (const [sound,expected] of [['chime','biz_chime.wav'],['ripple','biz_ripple.wav'],['spark','biz_spark.wav'],
    ['system','default'],['silent',undefined],['https://host/sound.wav',undefined],[undefined,undefined]]) {
    const {gateway,sent}=fake({sound});
    assert.equal(await gateway.send({pairId,messageId:mid}),'accepted-by-transport');
    assert.equal(sent[0].sound,expected);
    assert.equal(Object.hasOwn(sent[0],'sound'),expected!==undefined);
    assert.deepEqual(sent[0].data,{type:'chat-message'});
  }
});
