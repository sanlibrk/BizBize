import assert from 'node:assert/strict';
import test from 'node:test';
import { canReceiveChatNotifications, chatPushPresentation } from '../src/lib/chatPushPresentation';
import tones from '../config/chat-push-tones.json';

const remote = (sound?:unknown) => ({
  trigger:{type:'push',payload:{aps:{alert:{title:'BizBize Hasbihal',body:'Generic text'},...(sound===undefined?{}:{sound})}}},
  content:{data:{type:'chat-message'}, sound:sound==='default'?'default':sound?'custom':null},
});
test('active BizBize remote pushes enter Notification Center; only allowlisted sounds play',()=>{
  assert.deepEqual(chatPushPresentation(remote(),true),{
    shouldShowBanner:false,shouldShowList:true,shouldPlaySound:false,shouldSetBadge:false,
  });
  for (const sound of Object.values(tones)) {
    assert.deepEqual(chatPushPresentation(remote(sound),true),{
      shouldShowBanner:false,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false,
    });
  }
  assert.equal(chatPushPresentation(remote('other.wav'),true).shouldPlaySound,false);
  assert.equal(chatPushPresentation(remote({name:'default',critical:1}),true).shouldPlaySound,false);
  assert.equal(chatPushPresentation({ ...remote(), content:{data:{type:'chat-message'},sound:'default'} },true).shouldPlaySound,false);
});
test('local, unrelated and signed-out incoming notifications do not enter foreground list',()=>{
  const received=remote('default');
  for (const [input,paired] of [
    [received,false],
    [{...received,trigger:{type:'calendar'}},true],
    [{...received,content:{data:{type:'unknown'}}},true],
    [{...received,content:{}},true],
  ] as const) {
    const result=chatPushPresentation(input,paired);
    assert.equal(result.shouldShowList,false);
    assert.equal(result.shouldPlaySound,false);
  }
});
test('Notification Center-only or Lock Screen-only permission does not revoke an opted-in endpoint',()=>{
  for(const ios of [
    {allowsAlert:false,allowsDisplayInNotificationCenter:true},
    {allowsAlert:false,allowsDisplayOnLockScreen:true},
    {allowsAlert:true},
  ])assert.equal(canReceiveChatNotifications({granted:true,ios}),true);
  assert.equal(canReceiveChatNotifications({granted:false,ios:{allowsDisplayInNotificationCenter:true}}),false);
  assert.equal(canReceiveChatNotifications({granted:true,ios:{
    allowsAlert:false,allowsDisplayInNotificationCenter:false,allowsDisplayOnLockScreen:false,
  }}),false);
});
