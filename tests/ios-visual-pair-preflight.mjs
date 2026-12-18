import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, doc, onSnapshot, terminate } from 'firebase/firestore';
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8185');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099');
const app = initializeApp({apiKey:'demo-key-not-a-secret',projectId:'demo-yanyana',appId:'demo-yanyana'});
const auth = getAuth(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings:true});
const db = initializeFirestore(app, {experimentalAutoDetectLongPolling:true});
connectFirestoreEmulator(db,'127.0.0.1',8185);
function watch(ref) {
  return new Promise((resolve,reject) => {
    const timer=setTimeout(()=>{off(); reject(new Error('No server snapshot: '+ref.path));},15000);
    const off=onSnapshot(ref,{includeMetadataChanges:true},snap=>{
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      clearTimeout(timer); off(); resolve(snap.data());
    },err=>{clearTimeout(timer); off(); reject(err);});
  });
}
try {
  const {user} = await signInWithEmailAndPassword(auth,'viewer@example.test','LocalQa12345');
  assert.equal(user.emailVerified,true);
  const profile=await watch(doc(db,'sparkUsers',user.uid));
  assert.equal(profile?.pair_id,'ABCD1234ABCD');
  const pair=await watch(doc(db,'sparkPairs',profile.pair_id));
  assert.equal(pair?.status,'active'); assert.ok(pair?.members?.includes(user.uid));
  const message=await watch(doc(db,'sparkPairs',profile.pair_id,'messages','qa-message'));
  assert.equal(message?.body,'Bugün kahveye ne dersin?');
  console.log('PASS: authenticated client received server snapshots for profile, active pair and seeded chat message under unchanged rules');
} finally { await terminate(db); await deleteApp(app); }
