import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dockedChatKeyboard} from '../src/lib/chatKeyboardLayout';
const phone={width:390,height:844};
const inset=34;
test('the composer ends flush at the keyboard without double-counting safe area',()=>{
  assert.deepEqual(dockedChatKeyboard({screenY:543,width:390,height:301},phone,inset),{inset:267,keyboardHeight:301});
  assert.deepEqual(dockedChatKeyboard({screenY:520,width:390,height:324},phone,inset),{inset:290,keyboardHeight:324});
  assert.deepEqual(dockedChatKeyboard({screenY:844,width:390,height:301},phone,inset),{inset:0,keyboardHeight:0});
});
test('floating iPad, hardware, crossfade and invalid frames do not move the composer',()=>{
  const ipad={width:820,height:1180};
  for(const frame of [
    {screenY:590,width:320,height:280},
    {screenY:700,width:820,height:260},
    {screenY:0,width:820,height:300},
    {screenY:1180,width:820,height:0},
    {screenY:NaN,width:820,height:300},
  ]) assert.deepEqual(dockedChatKeyboard(frame,ipad,20),{inset:0,keyboardHeight:0});
  assert.deepEqual(dockedChatKeyboard({screenY:1127,width:820,height:53},ipad,20),{inset:33,keyboardHeight:53});
});
