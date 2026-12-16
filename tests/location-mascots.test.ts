import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LiveLocation, Member } from '../src/types';
import { locationMascot } from '../src/lib/pairAvatars';

test('a shared map marker resolves only the mascot of the same user in the same pair',()=>{
  const point:LiveLocation={user_id:'one',couple_id:'pair',latitude:0,longitude:0,accuracy:10,captured_at:'',updated_at:'',sharing:true};
  const members:Member[]=[
    {user_id:'one',couple_id:'other',slot:2},
    {user_id:'one',couple_id:'pair',slot:1},
    {user_id:'two',couple_id:'pair',slot:2},
  ];
  assert.equal(locationMascot(point,members),'Rex');
  assert.equal(locationMascot({...point,user_id:'two'},members),'Teddy');
  assert.equal(locationMascot({...point,sharing:false},members),undefined);
  assert.equal(locationMascot({...point,couple_id:'unrelated'},members),undefined);
});
