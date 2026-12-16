import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import { applyActionCode, connectAuthEmulator, createUserWithEmailAndPassword, initializeAuth, inMemoryPersistence,
  sendEmailVerification, signInWithEmailAndPassword } from 'firebase/auth';
import { collection, connectFirestoreEmulator, doc, getDocFromServer, getFirestore, onSnapshot, runTransaction,
  serverTimestamp, setDoc, Timestamp, writeBatch } from 'firebase/firestore';

const authPort=process.env.FIREBASE_AUTH_EMULATOR_HOST?.match(/^127\.0\.0\.1:(\d+)$/)?.[1];
const firestorePort=process.env.FIRESTORE_EMULATOR_HOST?.match(/^127\.0\.0\.1:(\d+)$/)?.[1];
const project='demo-biz-fresh';

test('Spark clean install: real SDK signup/email confirmation, two invites, correct join, live chat and second session', {
  skip:!authPort||!firestorePort,timeout:60_000,
},async()=>{
  const apps: ReturnType<typeof initializeApp>[]=[];
  const address='http://127.0.0.1:'+authPort;
  const password=randomUUID()+'Ab1!';
  function client(){
    const app=initializeApp({apiKey:'demo-key',projectId:project},randomUUID());
    apps.push(app);
    const auth=initializeAuth(app,{persistence:inMemoryPersistence});
    connectAuthEmulator(auth,address,{disableWarnings:true});
    const db=getFirestore(app);
    connectFirestoreEmulator(db,'127.0.0.1',Number(firestorePort));
    return {auth,db};
  }
  async function account(){
    const c=client(),email=randomUUID()+'@example.invalid';
    const {user}=await createUserWithEmailAndPassword(c.auth,email,password);
    assert.equal(user.emailVerified,false);
    const confirm=async()=>{
      await sendEmailVerification(user);
      const resp=await fetch(address+'/emulator/v1/projects/'+project+'/oobCodes');
      assert.ok(resp.ok);
      const data=await resp.json() as {oobCodes:{email:string;requestType:string;oobCode:string}[]};
      const code=data.oobCodes.find(v=>v.email===email&&v.requestType==='VERIFY_EMAIL')?.oobCode;
      assert.ok(code);
      await applyActionCode(c.auth,code);
      await user.reload();
      await user.getIdToken(true);
      assert.equal(user.emailVerified,true);
    };
    return {...c,uid:user.uid,email,confirm};
  }
  const firstCode=randomBytes(6).toString('hex').toUpperCase();
  const secondCode=randomBytes(6).toString('hex').toUpperCase();
  const wrongCode=randomBytes(6).toString('hex').toUpperCase();
  try{
    const a=await account(),b=await account(),other=await account();
    function createInvite(c:typeof a,code:string){
      const batch=writeBatch(c.db);
      batch.set(doc(c.db,'sparkPairs',code),{members:[c.uid],status:'pending',
        created_at:serverTimestamp(),expires_at:Timestamp.fromMillis(Date.now()+600_000)});
      batch.set(doc(c.db,'sparkUsers',c.uid),{pair_id:code});
      return batch.commit();
    }
    await assert.rejects(createInvite(a,firstCode));
    await a.confirm(); await b.confirm(); await other.confirm();
    await createInvite(a,firstCode);
    await createInvite(b,secondCode);
    assert.equal((await getDocFromServer(doc(a.db,'sparkUsers',a.uid))).data()?.pair_id,firstCode);
    const join=(code:string)=>runTransaction(b.db,async tx=>{
      const target=doc(b.db,'sparkPairs',code),mine=doc(b.db,'sparkPairs',secondCode);
      const invited=await tx.get(target);
      assert.equal(invited.data()?.status,'pending','Invalid invite');
      assert.notEqual(invited.data()?.members[0],b.uid);
      tx.update(mine,{status:'closed'});
      tx.update(target,{members:[invited.data()?.members[0],b.uid],status:'active'});
      tx.set(doc(b.db,'sparkUsers',b.uid),{pair_id:code});
    });
    await assert.rejects(join(wrongCode));
    assert.equal((await getDocFromServer(doc(b.db,'sparkUsers',b.uid))).data()?.pair_id,secondCode);
    await join(firstCode);
    await assert.rejects(getDocFromServer(doc(other.db,'sparkPairs',firstCode)));
    const second=client();
    const entered=await signInWithEmailAndPassword(second.auth,a.email,password);
    assert.equal(entered.user.uid,a.uid);
    assert.equal((await getDocFromServer(doc(second.db,'sparkUsers',a.uid))).data()?.pair_id,firstCode);
    assert.deepEqual((await getDocFromServer(doc(second.db,'sparkPairs',firstCode))).data()?.members,[a.uid,b.uid]);
    async function chat(sender:{db:typeof a.db;uid:string}, receiver:{db:typeof a.db}, body:string){
      const id=randomUUID(),collectionAt=collection(receiver.db,'sparkPairs',firstCode,'messages');
      const seen=new Promise<void>((resolve,reject)=>{
        let stop=()=>{};
        const timeout=setTimeout(()=>{stop();reject(new Error('Chat delivery timed out'));},7000);
        stop=onSnapshot(collectionAt,s=>{
          if (!s.metadata.fromCache&&s.docs.some(d=>d.id===id&&d.data().body===body)) {
            clearTimeout(timeout);stop();resolve();
          }
        },e=>{clearTimeout(timeout);stop();reject(e);});
      });
      await Promise.all([seen,setDoc(doc(sender.db,'sparkPairs',firstCode,'messages',id),{
        id,author_id:sender.uid,couple_id:firstCode,kind:'text',body,created_at:new Date().toISOString(),
        completed_at:null,memory_id:null,
      })]);
      await assert.rejects(getDocFromServer(doc(other.db,'sparkPairs',firstCode,'messages',id)));
    }
    await chat(a,b,'First session');
    await chat({...second,uid:a.uid},b,'Second session');
    await chat(b,second,'Partner reply');
  }finally{await Promise.all(apps.map(deleteApp));}
});
