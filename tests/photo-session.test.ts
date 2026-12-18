import test from 'node:test';
import assert from 'node:assert/strict';
import { photoSession } from '../src/lib/photoSession';

test('four photo entry points share editing with only chat visibility controls',()=>{
  assert.deepEqual(photoSession('chat'),{square:false,chatControls:true,edge:1024});
  assert.deepEqual(photoSession('memory'),{square:false,chatControls:false,edge:1024});
  assert.deepEqual(photoSession('profile'),{square:'profile',chatControls:false,edge:192});
  assert.deepEqual(photoSession('sticker'),{square:true,chatControls:false,edge:448});
});
