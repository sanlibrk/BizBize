import test from 'node:test';
import assert from 'node:assert/strict';
import makeConfig from '../app.config.js';
const captured = [process.env.BIZBIZE_IOS_CHAT_PUSH, process.env.BIZBIZE_APNS_ENV];
const start = {plugins:['expo-router'],ios:{bundleIdentifier:'test.bundle'},extra:{eas:{projectId:'synthetic-test'}}};
const set = (key,value) => { if (value === undefined) delete process.env[key]; else process.env[key] = value; };
test('production defaults to no push entitlement, pilot requires explicit match', () => {
  try {
    set('BIZBIZE_IOS_CHAT_PUSH',undefined); set('BIZBIZE_APNS_ENV',undefined);
    let result = makeConfig({config:start});
    assert.equal(result.extra.bizBizeChatPush,false);
    assert.deepEqual(result.plugins,['expo-router']);
    set('BIZBIZE_IOS_CHAT_PUSH','true');
    assert.throws(() => makeConfig({config:start}),/BIZBIZE_APNS_ENV/);
    for(const mode of ['development','production']) {
      set('BIZBIZE_APNS_ENV',mode);
      result=makeConfig({config:start});
      assert.equal(result.extra.bizBizeChatPush,true);
      assert.deepEqual(result.plugins,['expo-router',['expo-notifications',{mode}]]);
    }
  } finally {
    set('BIZBIZE_IOS_CHAT_PUSH',captured[0]); set('BIZBIZE_APNS_ENV',captured[1]);
  }
});
