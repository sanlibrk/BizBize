import test from 'node:test';
import assert from 'node:assert/strict';
import {choosePhotoSender,viewOncePresentation} from '../src/lib/viewOncePresentation';

test('view-once unavailable is explicit in normal chat photos and hidden in non-chat contexts',()=>{
  assert.equal(viewOncePresentation(true,false),'unavailable');
  assert.equal(viewOncePresentation(true,true),'available');
  assert.equal(viewOncePresentation(false,true),'hidden');
  assert.equal(viewOncePresentation(false,false),'hidden');
});
test('a once request never falls back to durable send',async()=>{
  const calls:string[]=[];
  const durable=async (photo:string)=>{calls.push('durable:'+photo);};
  const ephemeral=async (photo:string)=>{calls.push('once:'+photo);};
  assert.throws(()=>choosePhotoSender(true,durable,undefined),/unavailable/);
  assert.deepEqual(calls,[]);
  await choosePhotoSender(true,durable,ephemeral)('photo');
  await choosePhotoSender(false,durable,ephemeral)('ordinary');
  assert.deepEqual(calls,['once:photo','durable:ordinary']);
});
