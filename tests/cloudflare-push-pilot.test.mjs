import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';
import { createPilotAlarm, isPilotProject } from '../services/chat-push/cloudflare-alarm.mjs';
import { makePilotAccessToken } from '../services/chat-push/cloudflare-oauth.mjs';

const path = 'sparkPairs/A1B2C3D4E5F0/messages/01234567-1234-4234-8234-0123456789ab';
const time = Date.UTC(2026,11,10);
const storage = () => {
  let alarm = null; const state = new Map();
  const store = {
    getAlarm: async () => alarm,
    setAlarm: async v => { alarm = v; },
    get: async k => state.get(k),
    put: async (k, v) => {state.set(k,v);},
    transaction: fn => fn(store),
  };
  return store;
};

test('pilot rejects production and is disabled by default in the template', async () => {
  assert.equal(isPilotProject('biz-bize-65c02'), false);
  assert.equal(isPilotProject('biz-bize-push-pilot-abcd'), true);
  const db = storage();
  const x = createPilotAlarm({storage: db, enabled: () => false, readPage: assert.fail, send: assert.fail});
  await x.arm(); await x.alarm();
  assert.equal(await db.getAlarm(), null);
});

test('watchdog preserves the existing alarm and repeated calls share active work', async () => {
  const db = storage(); let reads = 0, sends = 0;
  const x = createPilotAlarm({storage:db, now:()=>time, enabled:()=>true,
    readPage: async ({minTime,limit,after}) => {
      reads++;
      assert.equal(minTime, time-70_000); assert.equal(limit, 2); assert.equal(after, null);
      return [{path, cursor: 'a'}, {path:'other/unsafe', cursor: 'b'}];
    },
    send: async ({pairId, messageId})=>{
      sends++; assert.equal(pairId, 'A1B2C3D4E5F0'); assert.match(messageId, /^01234567/);
      return 'accepted-by-transport';
    },
    onResult: v => assert.deepEqual(v, {candidate:2, accepted:1, unconfirmed:0}),
  });
  await db.setAlarm(time+100);
  await x.arm();
  assert.equal(await db.getAlarm(),time+100);
  await Promise.all([x.alarm(),x.alarm()]);
  assert.equal(reads,1); assert.equal(sends,1);
  assert.equal(await db.getAlarm(),time+25_000);
  assert.deepEqual(await db.get('pilot-budget'),{day:'2026-12-10',polls:1,rows:2});
});

test('read failures back off, no sender call, and persisted daily caps survive restarts', async () => {
  const db = storage();
  const make = readPage => createPilotAlarm({storage:db, now:()=>time, enabled:()=>true, readPage, send:assert.fail});
  const first = make(async () => { throw Error(); });
  await first.alarm(); assert.equal(await db.getAlarm(), time+50_000);
  await first.alarm(); assert.equal(await db.getAlarm(), time+100_000);
  await db.put('pilot-budget',{day:'2026-12-10',polls:3500,rows:0});
  await make(assert.fail).alarm(); assert.equal(await db.getAlarm(), time+300_000);
  await db.put('pilot-budget',{day:'2026-12-10',polls:12,rows:250});
  await make(assert.fail).alarm(); assert.equal(await db.getAlarm(), time+300_000);
});

test('OAuth signs only correct pilot account, fixed audience/scopes, and caches concurrent lookups', async () => {
  const {privateKey, publicKey} = generateKeyPairSync('rsa',{modulusLength:2048});
  const projectId='biz-bize-push-pilot-abcd';
  const credentials={project_id:projectId, client_email:'relay@'+projectId+'.iam.gserviceaccount.com',
    private_key:privateKey.export({type:'pkcs8',format:'pem'})};
  assert.throws(()=>makePilotAccessToken({credentials,projectId:'biz-bize-65c02'}), /does not match/);
  let requests=0;
  const token=makePilotAccessToken({credentials, projectId, now:()=>time, fetcher:async(url,opts)=>{
    requests++;
    assert.equal(url,'https://oauth2.googleapis.com/token');
    assert.equal(opts.redirect,'error');
    const [h,p,s]=opts.body.get('assertion').split('.');
    assert.ok(verify('RSA-SHA256', Buffer.from(h+'.'+p), publicKey, Buffer.from(s,'base64url')));
    const decoded=JSON.parse(Buffer.from(p,'base64url'));
    assert.equal(decoded.aud,url);
    assert.equal(decoded.iss,credentials.client_email);
    assert.equal(decoded.exp-decoded.iat,600);
    assert.deepEqual(decoded.scope.split(' '),[
      'https://www.googleapis.com/auth/datastore','https://www.googleapis.com/auth/identitytoolkit']);
    return Response.json({access_token:'opaque-test-token',expires_in:3600,token_type:'Bearer'});
  }});
  assert.deepEqual(await Promise.all([token(),token(),token()]),new Array(3).fill('opaque-test-token'));
  assert.equal(await token(),'opaque-test-token'); assert.equal(requests,1);
});
