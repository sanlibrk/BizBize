/** Test-only Firebase provider for the private Cloudflare relay. No ambient or client credentials. */
const TEST_PROJECT = /^biz-bize-push-pilot-[a-z0-9]{4,10}$/;
const PAIR = /^[A-F0-9]{12}$/;
const MESSAGE = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const UID = /^[a-zA-Z0-9_-]{1,128}$/;
const PUSH_TOKEN = /^(?:ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]{10,200}\]$/;
const HASH = /^[a-f0-9]{64}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const FIRESTORE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/;
const MAX_PAGE_SIZE = 12;
const MAX_DAY_ACCEPTS = 250;
const STATE = 'sparkPushInternal/reservations';
const ALLOWED_SCOPES = Object.freeze(['https://www.googleapis.com/auth/datastore', 'https://www.googleapis.com/auth/identitytoolkit']);
const valid = (pattern, value) => typeof value === 'string' && pattern.test(value);
const time = value => valid(FIRESTORE_TIME,value) && Number.isFinite(Date.parse(value)) ? Date.parse(value) : undefined;
const iso = value => new Date(value).toISOString();
const field = (val, type) => val && Object.hasOwn(val, type) ? val[type] : undefined;
const str = val => { const v = field(val, 'stringValue'); return typeof v === 'string' ? v : undefined; };
const bool = val => { const v = field(val, 'booleanValue'); return typeof v === 'boolean' ? v : undefined; };
const ref = val => ({referenceValue: val});
const string = val => ({stringValue: val});
const int = val => ({integerValue: String(val)});
const safeInt = val => {
  const raw = field(val, 'integerValue');
  if (!(typeof raw === 'number' || valid(/^-?\d+$/, raw))) return undefined;
  const number = Number(raw);
  return Number.isSafeInteger(number) ? number : undefined;
};
const arr = val => {
  const item = field(val, 'arrayValue');
  if (!item || typeof item !== 'object') return undefined;
  if (!Object.hasOwn(item, 'values')) return [];
  return Array.isArray(item.values) ? item.values : undefined;
};
const f = doc => doc?.fields ?? {};
function fail() { return new Error('Firebase pilot request was not confirmed.'); }
const eventShape = e => !!e && valid(PAIR,e.pairId) && valid(MESSAGE,e.messageId);

async function revisionOf(docs) {
  const pairs = docs.map(d => [d.name,d.missing ? null : d.updateTime]);
  // Preserve Firestore's original nanosecond timestamp, not its millisecond truncation.
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(pairs)));
  return Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2,'0')).join('');
}

export function makeCloudflareFirestore({projectId, getAccessToken, fetcher = fetch}) {
  if (!valid(TEST_PROJECT,projectId) || typeof getAccessToken !== 'function' || typeof fetcher !== 'function') {
    throw new TypeError('A dedicated BizBize pilot project and private Google OAuth provider are required.');
  }
  const resource = 'projects/' + projectId + '/databases/(default)/documents';
  const firestore = 'https://firestore.googleapis.com/v1/' + resource;
  const identity = 'https://identitytoolkit.googleapis.com/v1/projects/' + projectId + '/accounts:lookup?fields=users(localId,emailVerified,disabled)';
  const full = path => resource + '/' + path;

  async function session() {
    // The token issuer can use the two exact narrow OAuth scopes below. It must
    // hold only a dedicated throwaway-project service identity, never project Owner.
    let accessToken;
    try { accessToken = await getAccessToken(ALLOWED_SCOPES); }
    catch { throw fail(); }
    if (!valid(/^[A-Za-z0-9._~+-]{12,4096}$/, accessToken)) throw fail();
    return async (url, body, {empty = false, maxRows = null} = {}) => {
      try {
        const response = await fetcher(url, {method:'POST', redirect:'error',
          headers:{Authorization:'Bearer ' + accessToken,'Content-Type':'application/json'},
          body:JSON.stringify(body), signal:AbortSignal.timeout(7_000)});
        if (!response.ok) throw fail();
        if (empty) return null;
        const answer = await response.json();
        if (maxRows !== null && (!Array.isArray(answer) || answer.length > maxRows)) throw fail();
        return answer;
      } catch { throw fail(); }
    };
  }

  async function get(request, transaction, paths, fields) {
    const names = paths.map(full);
    const answer = await request(firestore + ':batchGet', {documents:names, transaction, mask:{fieldPaths:fields}}, {maxRows:names.length + 1});
    const byName = new Map();
    for (const row of answer) {
      const found = row?.found;
      const name = row?.missing ?? found?.name;
      if (!name) { if (row?.transaction || row?.readTime) continue; throw fail(); }
      if (!names.includes(name) || byName.has(name)) throw fail();
      if (row.missing) byName.set(name, { name, missing:true });
      else {
        if (time(found.updateTime) === undefined) throw fail();
        byName.set(name, found);
      }
    }
    if (names.some(n=>!byName.has(n))) throw fail();
    return names.map(n=>byName.get(n));
  }

  async function begin(request, readOnly) {
    const result = await request(firestore + ':beginTransaction', {options: readOnly ? {readOnly:{}} : {readWrite:{}}});
    if (!valid(/^[A-Za-z0-9_+/=-]{1,512}$/, result?.transaction)) throw fail();
    return result.transaction;
  }

  async function transaction(request, readOnly, work) {
    const tx = await begin(request,readOnly);
    let committed = false;
    try {
      const result = await work(tx);
      if (result?.write) {
        const resultAck=await request(firestore + ':commit',{transaction:tx,writes:[result.write]});
        if (!Array.isArray(resultAck?.writeResults) || resultAck.writeResults.length !== 1 ||
            time(resultAck.writeResults[0]?.updateTime) === undefined) throw fail();
        committed = true;
      }
      return result?.value;
    } finally {
      if (!committed) {
        try { await request(firestore + ':rollback',{transaction:tx},{empty:true}); }
        catch { /* a timed-out transaction remains non-authoritative */ }
      }
    }
  }

  async function activeUsers(request, ids) {
    if (ids.length !== 2 || new Set(ids).size !== 2 || !ids.every(x=>valid(UID,x))) return new Set();
    const answer = await request(identity,{localId:ids});
    if (!Array.isArray(answer?.users) || answer.users.length > 2) return new Set();
    const seen = new Set();
    const active = new Set();
    for (const user of answer.users) {
      if (!ids.includes(user?.localId) || seen.has(user.localId)) return new Set();
      seen.add(user.localId);
      // The Google REST response may omit the default false boolean.
      if (user.emailVerified === true && (user.disabled === false || user.disabled === undefined)) active.add(user.localId);
    }
    return active;
  }

  async function readEvent(request, transactionId, {pairId,messageId}) {
    const pairPath = 'sparkPairs/' + pairId;
    const [pairDoc,messageDoc] = await get(request,transactionId,[pairPath,pairPath + '/messages/' + messageId],
      ['members','status','id','couple_id','kind','author_id','deleted_at']);
    if (pairDoc.missing || messageDoc.missing || f(messageDoc).deleted_at !== undefined) return null;
    const members = arr(f(pairDoc).members)?.map(str);
    const author = str(f(messageDoc).author_id), kind = str(f(messageDoc).kind);
    const committedAtMs = time(messageDoc.createTime);
    if (str(f(pairDoc).status) !== 'active' || !members || members.length !== 2 || new Set(members).size !== 2 ||
        !members.every(x=>valid(UID,x)) || !members.includes(author) || kind !== 'text' ||
        str(f(messageDoc).id) !== messageId || str(f(messageDoc).couple_id) !== pairId ||
        committedAtMs === undefined) return null;
    const partner = members.find(id=>id!==author);
    const devicePath = 'sparkPushDevices/' + partner;
    const [senderDoc,recipientDoc,outBlock,inBlock,deviceDoc] = await get(request,transactionId,
      ['sparkUsers/' + author,'sparkUsers/' + partner,
        'sparkBlocks/' + author + '/accounts/' + partner, 'sparkBlocks/' + partner + '/accounts/' + author,devicePath],
      ['pair_id','owner','platform','optIn','sessionActive','optedInAt','expiresAt','token','language','soundPreference']);
    const d = f(deviceDoc), token = str(d.token);
    let matching = [];
    if (outBlock.missing && inBlock.missing && !deviceDoc.missing && str(d.pair_id) === pairId && valid(PUSH_TOKEN,token)) {
      const rows = await request(firestore + ':runQuery',{transaction:transactionId,structuredQuery:{
        select:{fields:[{fieldPath:'pair_id'}]}, from:[{collectionId:'sparkPushDevices'}],
        where:{fieldFilter:{field:{fieldPath:'token'},op:'EQUAL',value:string(token)}},limit:2,
      }},{maxRows:3});
      matching = rows.filter(r=>r?.document).map(r=>r.document);
      if (matching.some(x=>typeof x.name!=='string'||!x.name.startsWith(full('sparkPushDevices')+'/')||time(x.updateTime)===undefined)) throw fail();
    }
    const unique = matching.length === 1 && matching[0].name === deviceDoc.name;
    return {
      message:{id:messageId,coupleId:pairId,kind,authorId:author,committedAtMs},
      pair:{id:pairId,members,status:'active'},
      senderAccount:{id:author,enabled:!senderDoc.missing,pairId:str(f(senderDoc).pair_id)},
      recipientAccount:{id:partner,enabled:!recipientDoc.missing,pairId:str(f(recipientDoc).pair_id)},
      blocked:!outBlock.missing || !inBlock.missing,
      device:unique ? {owner:str(d.owner),platform:str(d.platform),optIn:bool(d.optIn),sessionActive:bool(d.sessionActive),
        optedInAtMs:time(field(d.optedInAt,'timestampValue')),expiresAtMs:time(field(d.expiresAt,'timestampValue')),
        token,language:str(d.language),soundPreference:str(d.soundPreference)} : undefined,
      revision:await revisionOf([pairDoc,messageDoc,senderDoc,recipientDoc,outBlock,inBlock,deviceDoc,...matching]),
    };
  }

  async function readPage({after,minTime,limit} = {}) {
    if (!Number.isSafeInteger(minTime) || minTime < 0 || minTime > 8.64e15 ||
        !Number.isSafeInteger(limit) || limit < 1) throw fail();
    const query = {
      select:{fields:[{fieldPath:'push_queued_at'}]},from:[{collectionId:'messages',allDescendants:true}],
      where:{fieldFilter:{field:{fieldPath:'push_queued_at'},op:'GREATER_THAN_OR_EQUAL',value:{timestampValue:iso(minTime)}}},
      orderBy:[{field:{fieldPath:'push_queued_at'},direction:'ASCENDING'},{field:{fieldPath:'__name__'},direction:'ASCENDING'}],
      limit:Math.min(MAX_PAGE_SIZE,limit),
    };
    // Strict cursor stays inside the same Firestore resource. All legitimate collection-group rows
    // can advance the cursor even if the relay subsequently rejects a non-Spark record.
    const safePath = /^(?:[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\/)*messages\/[a-zA-Z0-9_-]+$/;
    if (valid(safePath,after?.path) && time(after.timestamp) >= minTime) {
      query.startAt={values:[{timestampValue:after.timestamp},ref(full(after.path))],before:false};
    }
    const request = await session();
    const answer = await request(firestore + ':runQuery',{structuredQuery:query},{maxRows:query.limit + 1});
    const rows=[];
    for (const item of answer) {
      const raw=item?.document;
      if (!raw) continue;
      const prefix=resource + '/';
      if (typeof raw.name !== 'string' || !raw.name.startsWith(prefix)) throw fail();
      const path=raw.name.slice(prefix.length), timestamp=field(f(raw).push_queued_at,'timestampValue');
      if (time(timestamp) === undefined || !valid(safePath,path)) throw fail();
      rows.push({path,cursor:{path,timestamp}});
    }
    if (rows.length > query.limit) throw fail();
    return rows;
  }

  const store={
    readCanonical:async input=>{
      if (!eventShape(input)) return null;
      const request=await session();
      const value=await transaction(request,true,async tx=>({value:await readEvent(request,tx,input)}));
      if (!value) return null;
      const accounts=[value.senderAccount,value.recipientAccount];
      const active=await activeUsers(request,accounts.map(x=>x.id));
      for (const a of accounts) a.enabled = a.enabled && active.has(a.id);
      return value;
    },
    reserveIfEligible:async args=>{
      if (!eventShape(args) || !valid(UID,args.senderId) || !valid(UID,args.recipientId) || args.senderId===args.recipientId ||
          ![args.revision,args.eventKey,args.quietKey].every(x=>valid(HASH,x)) ||
          !Number.isSafeInteger(args.now) || args.now<0 || args.now>8.64e15 ||
          !Number.isSafeInteger(args.expiresAt) || args.expiresAt<=args.now || args.expiresAt>args.now+90_000 ||
          !Number.isSafeInteger(args.minIntervalMs) || args.minIntervalMs<0 ||
          !Number.isSafeInteger(args.limitPerMinute) || args.limitPerMinute<1) return false;
      const request=await session();
      const active=await activeUsers(request,[args.senderId,args.recipientId]);
      if (!active.has(args.senderId)||!active.has(args.recipientId)) return false;
      return transaction(request,false,async tx=>{
        const no={value:false};
        const event=await readEvent(request,tx,args);
        if (!event || event.revision!==args.revision || event.blocked!==false ||
            event.senderAccount.id!==args.senderId || event.recipientAccount.id!==args.recipientId ||
            !event.senderAccount.enabled || !event.recipientAccount.enabled ||
            event.senderAccount.pairId!==args.pairId || event.recipientAccount.pairId!==args.pairId ||
            event.device?.owner!==args.recipientId || event.device?.platform!=='ios' ||
            event.device?.sessionActive!==true || event.device?.optIn!==true ||
            !Number.isSafeInteger(event.device.expiresAtMs) || event.device.expiresAtMs<=args.now ||
            !Number.isSafeInteger(event.device.optedInAtMs) || event.device.optedInAtMs>event.message.committedAtMs ||
            event.message.committedAtMs>args.now || args.now-event.message.committedAtMs>=90_000 ||
            args.expiresAt>event.message.committedAtMs+90_000) return no;
        const [stateDoc]=await get(request,tx,[STATE],['day','dayTotal','recent']);
        const read=f(stateDoc);
        const day=iso(args.now).slice(0,10);
        const stateDay=stateDoc.missing ? '' : str(read.day);
        const count=stateDoc.missing ? 0 : safeInt(read.dayTotal);
        const raw=stateDoc.missing ? [] : arr(read.recent);
        if ((!stateDoc.missing && !valid(DATE,stateDay)) || !Number.isSafeInteger(count) || count<0 || count>MAX_DAY_ACCEPTS ||
            !raw || raw.length>45 || stateDay>day) return no;
        const recent=raw.map(item=>field(item,'mapValue')?.fields).map(v=>({
          at:safeInt(v?.at),key:str(v?.key),recipient:str(v?.recipient),
        }));
        if(recent.some(x=>!Number.isSafeInteger(x.at)||!valid(HASH,x.key)||!valid(HASH,x.recipient))) return no;
        const accepted=stateDay===day ? count : 0;
        const live=recent.filter(x=>x.at>=args.now-120_000);
        if (accepted>=MAX_DAY_ACCEPTS || live.some(x=>x.key===args.eventKey ||
            (x.recipient===args.quietKey && x.at>args.now-Math.max(15_000,args.minIntervalMs))) ||
            live.filter(x=>x.at>args.now-60_000).length>=Math.min(10,args.limitPerMinute)) return no;
        live.push({at:args.now,key:args.eventKey,recipient:args.quietKey});
        const fields={day:string(day),dayTotal:int(accepted+1),recent:{arrayValue:{values:live.map(x=>({mapValue:{fields:{
          at:int(x.at),key:string(x.key),recipient:string(x.recipient),
        }}}))}}};
        return {value:true,write:{update:{name:full(STATE),fields},currentDocument: stateDoc.missing ?
          {exists:false} : {updateTime:stateDoc.updateTime}}};
      });
    },
  };
  return {readPage,store};
}
