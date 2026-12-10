import test from 'node:test';
import assert from 'node:assert/strict';
import { makePilotFirebaseIdToken } from '../services/chat-push/cloudflare-firebase-auth.mjs';
import { makeClientQueue } from '../services/chat-push/cloudflare-client-queue.mjs';
import { pushScope, RELEASE_PROJECT } from '../services/chat-push/push-scope.mjs';

test('release and pilot require distinct opt-in scope, Firebase project and relay', () => {
  const pilot = 'biz-bize-push-pilot-6r2k9';
  assert.throws(() => pushScope(RELEASE_PROJECT), /Invalid/);
  assert.throws(() => pushScope(pilot,'release'), /Invalid/);
  assert.equal(pushScope(RELEASE_PROJECT,'release').queue, 'pushReleaseQueue');
  assert.throws(() => makePilotFirebaseIdToken({
    projectId:RELEASE_PROJECT, mode:'release', email:'push-relay-v2@'+RELEASE_PROJECT+'.invalid',
    apiKey:'AIza'+'a'.repeat(35), uid:'fake_user_release_1', password:'x'.repeat(48),
  }), /Invalid/);
});

test('release fetch is bounded and only looks in release queue', async () => {
  let calls = 0;
  const q = makeClientQueue({
    projectId:RELEASE_PROJECT, mode:'release', getIdToken:async()=> 'synthetic', storage:{}, transport:{},
    fetcher:async(url, opts)=>{
      calls++;
      assert.match(url, /projects\/biz-bize-65c02\/databases/);
      const query=JSON.parse(opts.body).structuredQuery;
      assert.deepEqual(query.from,[{collectionId:'pushReleaseQueue'}]);
      assert.equal(query.limit,2);
      return Response.json([{}]);
    },
  });
  assert.deepEqual(await q.readPage({minTime:0,limit:2}),[]);
  await assert.rejects(q.readPage({minTime:0,limit:3}),/Invalid queue limit/);
  assert.equal(calls,1);
});

test('a release queue build cannot use development APNs, a pilot app or a mixed project', async () => {
  const {default: config} = await import('../app.config.js');
  const valid = {
    EXPO_PUBLIC_FIREBASE_RELEASE_PUSH_QUEUE:'1', BIZBIZE_IOS_CHAT_PUSH:'true',
    BIZBIZE_APNS_ENV:'production', BIZBIZE_IOS_BUNDLE_IDENTIFIER:'com.sanlibrk.bizbize',
    EXPO_PUBLIC_FIREBASE_PROJECT_ID:RELEASE_PROJECT, EXPO_PUBLIC_FIREBASE_USE_EMULATORS:'0',
    EXPO_PUBLIC_FIREBASE_PILOT_QUEUE:'0', EAS_PROJECT_ID:'50c9cb19-c56a-4ab0-904f-1f1ffd0a9ab4',
  };
  const saved = Object.fromEntries(Object.keys(valid).map(k=>[k,process.env[k]]));
  try {
    Object.assign(process.env, valid);
    assert.equal(config({config:{}}).extra.bizBizeChatPush,true);
    for(const [key, value] of [
      ['BIZBIZE_APNS_ENV','development'], ['BIZBIZE_IOS_BUNDLE_IDENTIFIER','com.sanlibrk.bizbize.pushpilot'],
      ['EXPO_PUBLIC_FIREBASE_PROJECT_ID','demo-project'], ['EXPO_PUBLIC_FIREBASE_USE_EMULATORS','1'],
    ]){
      process.env[key]=value;
      assert.throws(()=>config({config:{}}),/exact signed BizBize production/);
      process.env[key]=valid[key];
    }
  } finally {
    for(const [k,v] of Object.entries(saved)) { if(v===undefined) delete process.env[k]; else process.env[k]=v; }
  }
});
