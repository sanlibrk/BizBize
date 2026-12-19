import test from 'node:test';
import assert from 'node:assert/strict';
import {makeViewOnceExpiryJob,MAINTENANCE_PAGE_SIZE} from '../services/view-once/maintenance.mjs';

test('expiry schedules only a bounded page of IDs, with no image access outside the transaction', async () => {
 const path = 'sparkPairs/ABCDEF987654/viewOncePayloads/photo-1';
 let scans = 0;
 const run = makeViewOnceExpiryJob({now:()=>1000,listExpiredPaths:async args=>{
  assert.deepEqual(args,{cutoff:1000,limit:MAINTENANCE_PAGE_SIZE});
  return scans++ ? [] : [path];
 },service:{sweepExpired:async ids=>{
  if (!ids.length) return 0;
  assert.deepEqual(ids,[{pairId:'ABCDEF987654',messageId:'photo-1'}]);
  return 1;
 }}});
 assert.deepEqual(await run(),{scanned:1,removed:1});
 assert.deepEqual(await run(),{scanned:0,removed:0});
});

test('an unexpected, duplicate or over-limit page never performs cleanup writes',async()=>{
 const path='sparkPairs/ABCDEF987654/viewOncePayloads/photo-1';
 for(const page of [[path,'accounts/private/viewOncePayloads/photo-1'],[path,path],Array(MAINTENANCE_PAGE_SIZE+1).fill(path)]) {
  const run=makeViewOnceExpiryJob({listExpiredPaths:async()=>page,service:{
   sweepExpired(){assert.fail('Unexpected deletion');}
  }});
  await assert.rejects(run,TypeError);
 }
});
