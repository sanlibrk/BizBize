import assert from 'node:assert/strict';
import {test} from 'node:test';
import {identifyLocation} from '../src/lib/locationIdentity';

const team=[{user_id:'a',couple_id:'pair',slot:1},{user_id:'b',couple_id:'pair',slot:2}];
const profile={names:{a:'Alice',b:'Bob'},nickname:'Local B',values:{b:{kind:'photo' as const,jpeg:'/9j/AA=='}}};
test('Map identity prefers own shared name and only uses nickname for partner',()=>{
  assert.deepEqual(identifyLocation('a','pair',team,'a',profile,'You',false),{label:'Alice',mascot:'Rex',jpeg:undefined});
  assert.deepEqual(identifyLocation('b','pair',team,'a',profile,'Partner',false),{label:'Local B',mascot:'Teddy',jpeg:'data:image/jpeg;base64,/9j/AA=='});
  assert.equal(identifyLocation('b','pair',team,'a',{...profile,nickname:''},'Partner',false).label,'Bob');
});
test('Foreign pair and preview do not expose real profile names or images',()=>{
  assert.deepEqual(identifyLocation('b','other',team,'a',profile,'Partner',false),{label:'Partner',mascot:undefined,jpeg:undefined});
  assert.deepEqual(identifyLocation('b','pair',team,'a',profile,'Partner',true),{label:'Partner',mascot:'Teddy',jpeg:undefined});
  assert.equal(identifyLocation('b','pair',team,'outsider',profile,'Partner',false).jpeg,undefined);
});
