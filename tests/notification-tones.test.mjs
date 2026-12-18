import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { test } from 'node:test';
// eslint-disable-next-line import/namespace -- The Worker uses standard JSON import attributes, unsupported by this lint resolver.
import { notificationSoundFields } from '../services/chat-push/notification-tones.mjs';
const tones = JSON.parse(readFileSync(new URL('../config/chat-push-tones.json', import.meta.url), 'utf8'));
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
  assert.equal(hashes.size,20);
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
      './assets/notification-tones/biz_rex.wav','./assets/notification-tones/biz_teddy.wav','./assets/notification-tones/biz_bize.wav',
      './assets/notification-tones/biz_cam.wav','./assets/notification-tones/biz_ahsap.wav','./assets/notification-tones/biz_piyano.wav',
      './assets/notification-tones/biz_damla.wav',
      './assets/notification-tones/biz_kivilcim.wav',
      './assets/notification-tones/biz_esinti.wav',
      './assets/notification-tones/biz_canim.wav',
      './assets/notification-tones/biz_yorunge.wav',
      './assets/notification-tones/biz_fisilti.wav',
      './assets/notification-tones/biz_boncuk.wav',
    ]);
  } finally{keys.forEach((k,i)=>{if(previous[i]===undefined)delete process.env[k];else process.env[k]=previous[i];});}
});

test('sound-only archive inherits production signing setup without opening text preview or acknowledging deployment',()=>{
  const {build}=JSON.parse(readFileSync(new URL('../eas.json',import.meta.url)));
  const sound=build['ios-store-push-sound-archive'];
  assert.equal(sound.extends,'ios-store-push-archive');
  assert.equal(sound.env.BIZBIZE_CHAT_PUSH_TONES,'true');
  assert.equal(sound.env.BIZBIZE_PUSH_CONTENT_PREVIEW,'false');
  assert.ok(!Object.hasOwn(sound.env,'BIZBIZE_PUSH_TONE_ROLLOUT_ACKNOWLEDGED'));
});
test('archive checker requires byte-identical APNs WAVs at the root of the .app',()=>{
  const app=mkdtempSync(resolve('.qa-notification-sounds-'));
  const run=()=>spawnSync(process.execPath,['scripts/check-archived-notification-tones.mjs',app],{
    env:{...process.env,BIZBIZE_CHAT_PUSH_TONES:'true'}, encoding:'utf8',
  });
  try{
    assert.notEqual(run().status,0);
    for(const file of Object.values(tones).filter(file=>file.endsWith('.wav')))
      copyFileSync(new URL('../assets/notification-tones/'+file,import.meta.url),resolve(app,file));
    const checked=run();
    assert.equal(checked.status,0,checked.stderr);
    copyFileSync(resolve(app,tones.chime),resolve(app,tones.crystal));
    assert.notEqual(run().status,0);
  }finally{rmSync(app,{recursive:true,force:true});}
});

test('combined signed candidate exposes both settings only with both rollout checks',()=>{
  const {build}=JSON.parse(readFileSync(new URL('../eas.json',import.meta.url)));
  const combined=build['ios-store-push-sound-preview-archive'];
  assert.equal(combined.extends,'ios-store-push-sound-archive');
  assert.deepEqual(combined.env,{BIZBIZE_PUSH_CONTENT_PREVIEW:'true'});
  const env={BIZBIZE_IOS_CHAT_PUSH:'true',BIZBIZE_CHAT_PUSH_TONES:'true',BIZBIZE_APNS_ENV:'production',
    BIZBIZE_PUSH_CONTENT_PREVIEW:combined.env.BIZBIZE_PUSH_CONTENT_PREVIEW,
    EXPO_PUBLIC_FIREBASE_PROJECT_ID:'biz-bize-65c02'};
  const code="const {extra}=require('./app.config.js')({config:{}}); if(!extra.bizBizeChatPushTones||!extra.bizBizePushContentPreview)process.exit(3)";
  const run=(tone='',preview='')=>spawnSync(process.execPath,['-e',code],{
    env:{...process.env,...env,BIZBIZE_PUSH_TONE_ROLLOUT_ACKNOWLEDGED:tone,BIZBIZE_PUSH_PREVIEW_ROLLOUT_ACKNOWLEDGED:preview},encoding:'utf8',
  });
  assert.match(run('', '1').stderr,/production push tone rules/);
  assert.match(run('1').stderr,/opt-in message-preview Rules/);
  const ready=run('1','1');
  assert.equal(ready.status,0,ready.stderr);
});
