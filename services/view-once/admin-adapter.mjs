/** Standalone, not mounted or deployed. Bind only to the expected Firebase project. */
export function makeViewOnceAdminIdentity(auth, projectId) {
  if (!projectId || auth?.app?.options?.projectId !== projectId)
    throw new TypeError('Wrong Firebase Auth project');
  return async bearer => {
    try {
      // The SDK performs signature, issuer, audience and expiration validation;
      // checkRevoked also rejects disabled/deleted users and revoked sessions.
      const claims = await auth.verifyIdToken(bearer, true);
      if (claims.aud !== projectId || claims.email_verified !== true ||
          !/^[A-Za-z0-9_-]{1,128}$/.test(claims.uid ?? '')) return null;
      return {uid:claims.uid,emailVerified:true};
    } catch { return null; }
  };
}

export function makeViewOnceAdminRepository({ db, projectId, serverTimestamp }) {
  if (!projectId || db?.projectId !== projectId || typeof serverTimestamp !== 'function')
    throw new TypeError('Wrong Firestore project');
  const pair = id => db.doc('sparkPairs/'+id);
  const profile = uid => db.doc('sparkUsers/'+uid);
  const message = (id,mid) => pair(id).collection('messages').doc(mid);
  const payload = (id,mid) => pair(id).collection('viewOncePayloads').doc(mid);
  const block = (a,b) => db.doc('sparkBlocks/'+a+'/accounts/'+b);

  return {
    // Admin Firestore only resolves runTransaction after a successful commit.
    write: work => db.runTransaction(async tx => {
      const read = async ref => (await tx.get(ref)).data();
      return work({
        pair: id=>read(pair(id)),
        profile: uid=>read(profile(uid)),
        blocked: async(a,b)=>(await tx.get(block(a,b))).exists,
        message: (id,mid)=>read(message(id,mid)),
        payload: async(id,mid)=>{
          const data=await read(payload(id,mid));
          if(!data || !(data.bytes instanceof Uint8Array) || !data.bytes.length) return undefined;
          return {...data,bytes: new Uint8Array(data.bytes)};
        },
        createPayload:(id,mid,data)=>tx.create(payload(id,mid),{...data,bytes:Buffer.from(data.bytes)}),
        createMessage:(id,mid,data)=>tx.create(message(id,mid),{...data,server_created_at:serverTimestamp()}),
        patchMessage:(id,mid,data)=>tx.update(message(id,mid),data),
        replaceWithTombstone:(id,mid,data)=>tx.set(message(id,mid),{...data,deleted_at:serverTimestamp()}),
        deletePayload:(id,mid)=>tx.delete(payload(id,mid)),
      });
    }, {maxAttempts:5}),
  };
}
