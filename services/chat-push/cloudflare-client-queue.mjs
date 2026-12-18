import { notificationPreview } from './notification-preview.mjs';
import { notificationSoundFields } from './notification-tones.mjs';
import {pushScope} from './push-scope.mjs';
import {createHash} from 'node:crypto';
const ID=/^[a-zA-Z0-9_-]{10,128}$/, PAIR=/^[A-F0-9]{12}$/;
const MID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const TOKEN=/^(ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]{10,200}\]$/;
const LABEL={tr:'Yeni mesajın var.',en:'You have a new message.',de:'Du hast eine neue Nachricht.'};
const iso=t=>new Date(t).toISOString();

export function makeClientQueue({projectId,mode='pilot',allowContentPreview=false,getIdToken,storage,transport,now=Date.now,fetcher=fetch}){
  const {queue,dispatch}=pushScope(projectId,mode);
  const path='projects/'+projectId+'/databases/(default)/documents';
  const root='https://firestore.googleapis.com/v1/'+path;
  const call=async(suffix,body,optional=false)=>{
    const response=await fetcher(root+suffix,{
      method:body?'POST':'GET', redirect:'error', signal:AbortSignal.timeout(4500),
      headers:{Authorization:'Bearer '+await getIdToken(),'Content-Type':'application/json'},
      ...(body?{body:JSON.stringify(body)}:{})
    });
    if(optional && [403,404,409,412].includes(response.status))return null;
    if(!response.ok)throw Error('Pilot queue request failed');
    return response.json();
  };
  const shape=(d,mid)=>{
    if(!d || d.name!==path+'/'+queue+'/'+mid || !MID.test(mid)) return null;
    const f=d.fields??{}, pairId=f.pair_id?.stringValue, sender=f.sender?.stringValue,
      recipient=f.recipient?.stringValue, stamp=f.queued_at?.timestampValue;
    if(!PAIR.test(pairId??'') || !ID.test(sender??'') || !ID.test(recipient??'') ||
       sender===recipient || !Number.isFinite(Date.parse(stamp))) return null;
    return {pairId,sender,recipient,stamp};
  };
  const readPage=async({after,minTime,limit})=>{
    if(!Number.isInteger(limit)||limit<1||limit>2)throw Error('Invalid queue limit');
    const structuredQuery={
      from:[{collectionId:queue}],
      where:{fieldFilter:{field:{fieldPath:'queued_at'},op:'GREATER_THAN_OR_EQUAL',value:{timestampValue:iso(minTime)}}},
      orderBy:[{field:{fieldPath:'queued_at'},direction:'ASCENDING'},{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit,
    };
    if(after && Date.parse(after.stamp)>=minTime && MID.test(after.mid)){
      structuredQuery.startAt={before:false,values:[{timestampValue:after.stamp},{referenceValue:path+'/'+queue+'/'+after.mid}]};
    }
    const rows=await call(':runQuery',{structuredQuery});
    if(!Array.isArray(rows) || rows.length>limit+1)throw Error('Invalid queue response');
    return rows.flatMap(({document:d})=>{
      const mid=d?.name?.split('/').at(-1), event=shape(d,mid);
      return event?[{path:'sparkPairs/'+event.pairId+'/messages/'+mid,cursor:{mid,stamp:event.stamp}}]:[];
    });
  };
  const send=async({pairId,messageId})=>{
    if(!PAIR.test(pairId)||!MID.test(messageId))return 'skipped';
    const fresh=async()=>shape(await call('/'+queue+'/'+messageId,undefined,true),messageId);
    const event=await fresh();
    const at=now(), atMs=Date.parse(event?.stamp);
    if(event?.pairId!==pairId||!Number.isFinite(atMs)||atMs>at||at-atMs>=90_000)return 'skipped';
    const limitKey='quiet:'+createHash('sha256').update(event.recipient).digest('hex');
    if((await storage.get(limitKey)??0)+15_000>at)return 'skipped';
    const claimWrites=[{
      update:{name:path+'/'+dispatch+'/'+messageId,fields:{}},currentDocument:{exists:false},
      updateTransforms:[{fieldPath:'claimed_at',setToServerValue:'REQUEST_TIME'}],
    }];
    if(mode==='release') claimWrites.push({
      update:{name:path+'/pushReleaseAccess/'+event.recipient,fields:{
        pair_id:{stringValue:pairId},message_id:{stringValue:messageId},
      }},
      updateTransforms:[{fieldPath:'claimed_at',setToServerValue:'REQUEST_TIME'}],
    });
    const claim=await call(':commit',{writes:claimWrites},true);
    if(claim?.writeResults?.length!==claimWrites.length)return 'skipped';
    const devicePath='/sparkPushDevices/'+event.recipient;
    const device=await call(devicePath,undefined,true);
    const f=device?.fields??{}, token=f.token?.stringValue, lang=f.language?.stringValue;
    if(!TOKEN.test(token??'')||f.owner?.stringValue!==event.recipient||f.pair_id?.stringValue!==pairId||
       !(Date.parse(f.optedInAt?.timestampValue)<=atMs)||!(Date.parse(f.expiresAt?.timestampValue)>now()))return 'skipped';
    if((await fresh())?.stamp!==event.stamp||now()-atMs>=90_000)return 'skipped';
    if(mode==='release' && (f.platform?.stringValue!=='ios' || f.optIn?.booleanValue!==true ||
       f.sessionActive?.booleanValue!==true))return 'skipped';
    let preview, sound=f.soundPreference?.stringValue;
    const consent = f.contentPreviewAt?.timestampValue;
    const reg = f.registration_id?.stringValue;
    if (mode==='release' && allowContentPreview && MID.test(reg??'') && Date.parse(consent)<=atMs) {
      const messagePath='/sparkPairs/'+pairId+'/messages/'+messageId;
      const result=await call(messagePath+'?mask.fieldPaths=body',undefined,true).catch(()=>null);
      if(result?.name===path+messagePath && typeof result.updateTime==='string' && Object.keys(result.fields??{}).length===1)
        preview=notificationPreview(result.fields?.body?.stringValue);
      if(preview) {
        // Don't send to a device superseded during the exact preview read.
        const again=(await call(devicePath,undefined,true).catch(()=>null))?.fields;
        if(again?.token?.stringValue!==token || again?.registration_id?.stringValue!==reg
           || again?.owner?.stringValue!==event.recipient || again?.pair_id?.stringValue!==pairId
           || again?.optIn?.booleanValue!==true || again?.sessionActive?.booleanValue!==true
           || !(Date.parse(again?.expiresAt?.timestampValue)>now())) return 'skipped';
        if(again.contentPreviewAt?.timestampValue!==consent) preview=undefined;
        sound=again.soundPreference?.stringValue;
        if((await fresh())?.stamp!==event.stamp||now()-atMs>=90_000)return 'skipped';
        if(preview) {
          // The final check reads only the ID and server version, never another copy of the body.
          const unchanged=await call(messagePath+'?mask.fieldPaths=id',undefined,true).catch(()=>null);
          if(unchanged?.name!==path+messagePath || unchanged.updateTime!==result.updateTime ||
             unchanged.fields?.id?.stringValue!==messageId || Object.keys(unchanged.fields??{}).length!==1)
            preview=undefined;
        }
      }
    }
    if(now()-atMs>=90_000)return 'skipped';
    await storage.put(limitKey,at);
    try {
      await transport.send({to:token,title:'BizBize Hasbihal',body:preview ?? (Object.hasOwn(LABEL,lang)?LABEL[lang]:LABEL.tr),
        ...notificationSoundFields(sound),data:{type:'chat-message'},expiration:Math.floor((atMs+90_000)/1000)});
      return 'accepted-by-transport';
    } catch {return 'transport-unconfirmed';}
  };
  return {readPage,send};
}
