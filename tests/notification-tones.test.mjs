import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import tones from '../config/chat-push-tones.json' with { type:'json' };
import { notificationSoundFields } from '../services/chat-push/notification-tones.mjs';
const appConfig=createRequire(import.meta.url)('../app.config.js');
test('bundled notifications are distinct short mono 16-bit PCM WAVs and allowlisted by ID',()=>{
  const hashes=new Set();
  for(const [tone,resource] of Object.entries(tones)){
    assert.deepEqual(notificationSoundFields(tone),{sound:resource});
    if(tone==='system')continue;
    const byte=readFileSync(new URL('../assets/notification-tones/'+resource,import.meta.url));
    assert.equal(byte.toString('ascii',0,4),'RIFF');
    assert.equal(byte.toString('ascii',8,12),'WAVE');
    assert.equal(byte.readUInt16LE(20),1);
    assert.equal(byte.readUInt16LE(22),1);
    assert.equal(byte.readUInt16LE(34),16);
    assert.ok((byte.length-44)/byte.readUInt32LE(28)<1);
    assert.ok(byte.subarray(44).some(sample=>sample!==0), 'tone is not silent');
    hashes.add(byte.toString('base64'));
  }
  assert.equal(hashes.size,7);
  for(const item of ['silent','../escape.wav','__proto__',null,undefined])assert.deepEqual(notificationSoundFields(item),{});
});
test('tone UI and APNs resource list require explicit release rollout readiness',()=>{
  const keys=['BIZBIZE_IOS_CHAT_PUSH','BIZBIZE_CHAT_PUSH_TONES','BIZBIZE_APNS_ENV','EXPO_PUBLIC_FIREBASE_PROJECT_ID','BIZBIZE_PUSH_TONE_ROLLOUT_ACKNOWLEDGED'];
  const previous=keys.map(k=>process.env[k]);
  try{
    for(const k of keys)delete process.env[k];
    assert.equal(appConfig({config:{}}).extra.bizBizeChatPushTones,false);
    Object.assign(process.env,{BIZBIZE_IOS_CHAT_PUSH:'true',BIZBIZE_CHAT_PUSH_TONES:'true',BIZBIZE_APNS_ENV:'production',
      EXPO_PUBLIC_FIREBASE_PROJECT_ID:'biz-bize-65c02'});
    assert.throws(()=>appConfig({config:{}}),/production push tone rules/);
    process.env.BIZBIZE_PUSH_TONE_ROLLOUT_ACKNOWLEDGED='1';
    const config=appConfig({config:{}});
    assert.equal(config.extra.bizBizeChatPushTones,true);
    assert.deepEqual(config.plugins[0][1].sounds,[
      './assets/notification-tones/biz_chime.wav','./assets/notification-tones/biz_ripple.wav','./assets/notification-tones/biz_spark.wav',
      './assets/notification-tones/biz_dawn.wav',
      './assets/notification-tones/biz_pulse.wav',
      './assets/notification-tones/biz_echo.wav',
      './assets/notification-tones/biz_crystal.wav',
    ]);
  } finally{keys.forEach((k,i)=>{if(previous[i]===undefined)delete process.env[k];else process.env[k]=previous[i];});}
});
