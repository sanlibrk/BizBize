import test from 'node:test';
import assert from 'node:assert/strict';
import { makePilotFirebaseIdToken } from '../services/chat-push/cloudflare-firebase-auth.mjs';

const projectId='biz-bize-push-pilot-6r2k9', uid='fake_relay_uid_12346';
const args={projectId, uid, apiKey:'AIza'+'a'.repeat(35), email:'push-relay@'+projectId+'.invalid', password:'x'.repeat(48)};
const stamp=1796898000000;
const makeToken=(changes={})=>'e30.'+Buffer.from(JSON.stringify({aud:projectId,iss:'https://securetoken.google.com/'+projectId,sub:uid,exp:stamp/1000+3600,...changes})).toString('base64url')+'.signature';
const json=(obj)=>new Response(JSON.stringify(obj),{headers:{'content-type':'application/json'}});

test('uses only the Firebase Auth sign-in endpoint and reuses current ID token', async () => {
  let calls=0;
  const get=makePilotFirebaseIdToken({...args,now:()=>stamp, fetcher:async (url,o)=>{
    calls++;
    assert.equal(new URL(url).origin,'https://identitytoolkit.googleapis.com');
    assert.equal(new URL(url).pathname,'/v1/accounts:signInWithPassword');
    assert.equal(o.redirect,'error');
    assert.equal(JSON.parse(o.body).email,args.email);
    return json({localId:uid,idToken:makeToken(),refreshToken:'discard'});
  }});
  assert.deepEqual(await Promise.all([get(),get(),get()]),Array(3).fill(makeToken()));
  assert.equal(await get(),makeToken());
  assert.equal(calls,1);
});
test('never permits production or a different Firebase identity', async () => {
  assert.throws(()=>makePilotFirebaseIdToken({...args,projectId:'biz-bize-65c02'}),/Invalid/);
  assert.throws(()=>makePilotFirebaseIdToken({...args,email:'owner@example.com'}),/Invalid/);
  for(const changes of [{aud:'wrong'},{iss:'https://example.org'},{sub:'wrong'},{exp:stamp/1000}]){
    const get=makePilotFirebaseIdToken({...args,now:()=>stamp,fetcher:async()=>json({localId:uid,idToken:makeToken(changes)})});
    await assert.rejects(get(), /Firebase pilot login failed/);
  }
});

test('allows the rotated relay address only on the same pilot project', async () => {
  const email = 'push-relay-v2@' + projectId + '.invalid';
  const get = makePilotFirebaseIdToken({...args, email, now:()=>stamp, fetcher:async(_url, request)=>{
    assert.equal(JSON.parse(request.body).email, email);
    return json({localId:uid,idToken:makeToken()});
  }});
  assert.equal(await get(), makeToken());
  assert.throws(()=>makePilotFirebaseIdToken({...args,email:'push-relay-v2@other.invalid'}),/Invalid/);
});
