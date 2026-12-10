import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { checkPairDocument, startupRoute, type PairStartup } from '../src/lib/pairStartup';

const route = (pair: PairStartup, loadedPair?: string, loadedMemberCount = 0) =>
  startupRoute({ ready: true, preview: false, verified: true, pair, loadedPair, loadedMemberCount });

test('sign-in readiness does not show pairing before the server confirms membership', () => {
  assert.equal(route({ status: 'checking' }), 'pair-loading');
  assert.equal(route({ status: 'unavailable' }), 'pair-loading');
  assert.equal(route({ status: 'checking' }, 'old', 2), 'pair-loading');
  assert.equal(route({ status: 'paired', pairId: 'new' }, 'old', 2), 'pair-loading');
  assert.equal(route({ status: 'paired', pairId: 'new' }, 'new', 1), 'pair-loading');
  assert.equal(route({ status: 'paired', pairId: 'new' }, 'new', 2), 'chat');
});

test('only confirmed unpaired and pending states show the invitation interface', () => {
  assert.equal(route({ status: 'unpaired' }), 'pairing');
  assert.equal(route({ status: 'unpaired' }, 'old', 2), 'pair-loading');
  assert.equal(route({ status: 'pending', pairId: 'new' }), 'pair-loading');
  assert.equal(route({ status: 'pending', pairId: 'new' }, 'new', 1), 'pairing');
});

test('auth and email verification gate main content, while preview still opens chat', () => {
  const pair = {status:'paired',pairId:'pair'} as const;
  const input = { ready:true, preview:false, pair, loadedPair:'pair', loadedMemberCount:2 };
  assert.equal(startupRoute({ ...input, verified:undefined }), 'sign-in');
  assert.equal(startupRoute({ ...input, verified:false }), 'verify-email');
  assert.equal(startupRoute({ ...input, verified:false, ready:false }), 'auth-loading');
  assert.equal(startupRoute({ ...input, verified:undefined, preview:true }), 'chat');
});

test('a pointer alone, duplicate, incomplete or foreign membership cannot open chat', () => {
  assert.deepEqual(checkPairDocument('me','pair',undefined,true), {status:'unavailable'});
  for (const members of [['foreign','partner'], ['me','me'], ['me'], ['me',null], ['me','']]) {
    assert.deepEqual(checkPairDocument('me','pair',{status:'active',members},true), {status:'unavailable'});
  }
  assert.deepEqual(checkPairDocument('me','pair',{status:'active',members:['me','partner']},true), {status:'paired',pairId:'pair'});
  assert.deepEqual(checkPairDocument('me','pair',{status:'pending',members:['me']},true), {status:'pending',pairId:'pair'});
  assert.deepEqual(checkPairDocument('me','pair',{status:'closed',members:['me','partner']},true), {status:'unpaired'});
  assert.deepEqual(checkPairDocument('me','pair',{status:'closed',members:['foreign']},true), {status:'unavailable'});
});
