import test from 'node:test';
import assert from 'node:assert/strict';
import {makeViewOnce} from '../services/view-once/contract.mjs';

const scope={uid:'recipient',pairId:'ABCDEF123456',messageId:'photo',emailVerified:true};
function fixture() {
  let time=99, missedCommit;
  const writes=[];
  const tx={
    pair:()=>({status:'active',members:['sender','recipient']}),
    profile:()=>({pair_id:scope.pairId}),
    blocked:()=>false,
    message:()=>({view_once:true,author_id:'sender'}),
    payload:()=>({recipient:'recipient',author:'sender',expiresAt:100,bytes:Uint8Array.of(1)}),
    deletePayload:()=>writes.push('delete'),
    patchMessage:(_pair,_id,fields)=>writes.push(fields),
  };
  const service=makeViewOnce({now:()=>time,repository:{write:async work=>{
    const result=await work(tx);
    missedCommit?.();
    return result;
  }}});
  return {service,tx,writes,expire:()=>{time=100;},onCommit:fn=>{missedCommit=fn;}};
}

test('expiry during transactional reads prevents returning protected bytes',async()=>{
  const f=fixture();
  const original=f.tx.payload;
  f.tx.payload=()=>{f.expire();return original();};
  await assert.rejects(f.service.open(scope),/unavailable/);
  assert.deepEqual(f.writes,['delete',{view_once_expired:true}]);
});

test('commit delayed until expiry consumes but never returns protected bytes',async()=>{
  const f=fixture();
  f.onCommit(f.expire);
  await assert.rejects(f.service.open(scope),/unavailable/);
  assert.equal(f.writes[0],'delete');
});

test('the chosen duration starts at send and an idempotent retry never extends it',async()=>{
 for(const seconds of [15,30,60,90,120]){
   let clock=1000, stored, msg;
   const tx={pair:()=>({status:'active',members:['sender','recipient']}),profile:()=>({pair_id:scope.pairId}),
     blocked:()=>false,message:()=>msg,
     createPayload:(_p,_i,doc)=>{stored=doc;},createMessage:(_p,_i,doc)=>{msg=doc;},
     payload:()=>stored,deletePayload:()=>{stored=undefined;},patchMessage:()=>{}};
   const service=makeViewOnce({now:()=>clock,validatePhoto:bytes=>({bytes}),repository:{write:fn=>fn(tx)}});
   const sender={...scope,uid:'sender'};
   await assert.rejects(service.send(sender,Uint8Array.of(1),61),/invalid-duration/);
   await service.send(sender,Uint8Array.of(1),seconds);
   assert.equal(stored.expiresAt,1000+seconds*1000);
   assert.equal(Date.parse(msg.view_once_expires_at),stored.expiresAt);
   clock=stored.expiresAt;
   await service.send(sender,Uint8Array.of(1),seconds===15?120:15);
   assert.equal(stored.expiresAt,clock);
   await assert.rejects(service.open(scope),/unavailable/);
   assert.equal(stored,undefined);
 }
});
