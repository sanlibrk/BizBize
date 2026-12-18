import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { makeClientQueue } from '../services/chat-push/cloudflare-client-queue.mjs';
import { MAX_PREVIEW_BYTES, MAX_PREVIEW_CODEPOINTS, notificationPreview } from '../services/chat-push/notification-preview.mjs';

const config=createRequire(import.meta.url)('../app.config.js');
test('notification excerpt removes controls/bidi selectors and caps Unicode code points and transport bytes',()=>{
  assert.equal(notificationPreview('  Merhaba \u202e\n bugün  '),'Merhaba bugün');
  assert.equal(notificationPreview('   \t'),undefined);
  assert.equal(notificationPreview('a'.repeat(5000)),undefined);
  for (const input of ['a'.repeat(120),'🐣'.repeat(200),'Randevu: 12.00 ☀']) {
    const result=notificationPreview(input);
    assert.ok(Array.from(result).length<=MAX_PREVIEW_CODEPOINTS);
    assert.ok(Buffer.byteLength(result)<=MAX_PREVIEW_BYTES);
    assert.equal(result.includes('�'),false);
  }
});
test('client release needs explicit preview opt-in flag and planned authorized rollout',()=>{
  const keys=['BIZBIZE_IOS_CHAT_PUSH','BIZBIZE_APNS_ENV','BIZBIZE_PUSH_CONTENT_PREVIEW','BIZBIZE_PUSH_PREVIEW_ROLLOUT_ACKNOWLEDGED','EXPO_PUBLIC_FIREBASE_PROJECT_ID'];
  const old=keys.map(k=>process.env[k]);
  try {
    keys.forEach(k=>delete process.env[k]);
    assert.equal(config({config:{}}).extra.bizBizePushContentPreview,false);
    Object.assign(process.env,{BIZBIZE_IOS_CHAT_PUSH:'true',BIZBIZE_APNS_ENV:'production',BIZBIZE_PUSH_CONTENT_PREVIEW:'true',
      EXPO_PUBLIC_FIREBASE_PROJECT_ID:'biz-bize-65c02'});
    assert.throws(()=>config({config:{}}),/Verify the exact opt-in/);
    process.env.BIZBIZE_PUSH_PREVIEW_ROLLOUT_ACKNOWLEDGED='1';
    assert.equal(config({config:{}}).extra.bizBizePushContentPreview,true);
  }finally{keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];});}
});
const now=1796898000000, projectId='biz-bize-65c02', root='projects/'+projectId+'/databases/(default)/documents';
const pairId='AABBCC123456', messageId='31654321-1234-4321-abcd-123456789101';
const registration='07654321-1234-4321-abcd-123456789102', sender='fixture_author', recipient='fixture_recipient';
const str=stringValue=>({stringValue}), time=t=>({timestampValue:new Date(t).toISOString()});
const event={name:root+'/pushReleaseQueue/'+messageId,fields:{
  pair_id:str(pairId),sender:str(sender),recipient:str(recipient),queued_at:time(now-3000),
}};
const paths={ preview:'/sparkPairs/'+pairId+'/messages/'+messageId, device:'/sparkPushDevices/'+recipient, event:'/pushReleaseQueue/'+messageId };
async function simulate({flag=true,oldConsent=now-4000,changed=false,blocked=false,denied=false,extra=false,replaced=false,edited=false,tone,latestTone,inactive=false}={}){
  const calls=[], sent=[], cache=new Map();
  let deviceCalls=0,eventCalls=0;
  const device={fields:{owner:str(recipient),pair_id:str(pairId),token:str('ExpoPushToken[fixture_123456789]'),
    registration_id:str(registration),language:str('en'),optedInAt:time(now-6000),expiresAt:time(now+50000),
    platform:str('ios'),optIn:{booleanValue:!inactive},sessionActive:{booleanValue:true},
    ...(tone ? {soundPreference:str(tone)} : {}),
    ...(oldConsent===null?{}:{contentPreviewAt:time(oldConsent)}),
  }};
  const gateway=makeClientQueue({projectId,mode:'release',allowContentPreview:flag,getIdToken:async()=>'synthetic',
    storage:{get:async key=>cache.get(key),put:async(key,value)=>cache.set(key,value)},now:()=>now,
    transport:{send:async payload=>void sent.push(payload)},fetcher:async(url,options)=>{
      const parsed=new URL(url);const path=parsed.pathname.slice(parsed.pathname.indexOf('/documents')+'/documents'.length);
      calls.push(path);
      if(path===paths.event) return Response.json(event,{status:++eventCalls>2&&blocked?403:200});
      if(path===':commit'){
        const body=JSON.parse(options.body);
        assert.equal(body.writes[0].update.name,root+'/pushReleaseDispatch/'+messageId);
        assert.equal(body.writes[1].update.name,root+'/pushReleaseAccess/'+recipient);
        return Response.json({writeResults:[{},{}]});
      }
      if(path===paths.device){
        if(++deviceCalls>1&&changed) return Response.json({fields:{...device.fields,contentPreviewAt:undefined}});
        if(deviceCalls>1&&replaced) return Response.json({fields:{...device.fields,token:str('ExpoPushToken[fixture_second]')}});
        if(deviceCalls>1&&latestTone!==undefined) return Response.json({fields:{...device.fields,soundPreference:latestTone?str(latestTone):undefined}});
        return Response.json(device);
      }
      if(path===paths.preview){
        if(parsed.searchParams.get('mask.fieldPaths')==='id')
          return Response.json({name:root+paths.preview,updateTime:edited?'changed':'version',fields:{id:str(messageId)}});
        assert.deepEqual(parsed.searchParams.getAll('mask.fieldPaths'),['body']);
        return Response.json({name:root+paths.preview,updateTime:'version',fields:{body:str('Message text \n synthetic'),
          ...(extra?{photo_bytes:{bytesValue:'fake'}}:{})}},{status:denied?403:200});
      }
      throw Error('Unexpected private read');
    }});
  const result=await gateway.send({pairId,messageId});
  assert.deepEqual(sent.map(x=>x.data),sent.map(()=>({type:'chat-message'})));
  assert.ok(![...cache.values()].includes('Message text synthetic'));
  return {result,calls,sent};
}
test('legacy default, disabled worker and opt-in after queue never read the private text',async()=>{
  for(const config of [{oldConsent:null},{flag:false},{oldConsent:now-2000}]){
    const {sent,calls}=await simulate(config);
    assert.equal(sent[0].body,'You have a new message.');
    assert.equal(calls.includes(paths.preview),false);
  }
});
test('explicit consent may read only one masked body; revoke, media/denied and extra fields fail closed',async()=>{
  const normal=await simulate();
  assert.equal(normal.result,'accepted-by-transport');
  assert.equal(normal.sent[0].body,'Message text synthetic');
  assert.equal(normal.calls.filter(path=>path===paths.preview).length,2);
  for(const config of [{changed:true},{extra:true},{denied:true},{edited:true}])
    assert.equal((await simulate(config)).sent[0].body,'You have a new message.');
  for(const config of [{replaced:true},{blocked:true}]){
    const result=await simulate(config);
    assert.equal(result.result,'skipped');assert.deepEqual(result.sent,[]);
  }
});

test('release push retains chosen audio and rechecks audio when resolving text preview', async()=>{
  const configured=await simulate({tone:'chime', flag:false});
  assert.equal(configured.sent[0].sound,'biz_chime.wav');
  const changed=await simulate({tone:'chime',latestTone:'spark'});
  assert.equal(changed.sent[0].sound,'biz_spark.wav');
  const silent=await simulate({tone:'chime',latestTone:null});
  assert.ok(!Object.hasOwn(silent.sent[0],'sound'));
  assert.equal((await simulate({tone:'chime',inactive:true})).result,'skipped');
});

test('sound-only release sends each original tone without reading or carrying chat text',async()=>{
  for (const [tone, file] of [
    ['rex','biz_rex.wav'],['teddy','biz_teddy.wav'],['biz-bize','biz_bize.wav'],
    ['cam','biz_cam.wav'],['ahsap','biz_ahsap.wav'],['piyano','biz_piyano.wav'],
    ['damla','biz_damla.wav'],
    ['kivilcim','biz_kivilcim.wav'],
    ['esinti','biz_esinti.wav'],
    ['canim','biz_canim.wav'],
    ['yorunge','biz_yorunge.wav'],
    ['fisilti','biz_fisilti.wav'],
    ['boncuk','biz_boncuk.wav'],
    ['system','default'],['silent',undefined],
  ]) {
    const {calls,sent,result}=await simulate({flag:false,tone});
    assert.equal(result,'accepted-by-transport');
    assert.equal(sent[0].sound,file);
    assert.equal(Object.hasOwn(sent[0],'sound'),file!==undefined);
    assert.equal(sent[0].body,'You have a new message.');
    assert.equal(calls.includes(paths.preview),false);
  }
});
