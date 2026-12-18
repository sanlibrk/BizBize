import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { loadCameraRecents } from '../src/lib/cameraRecents';

const granted = { status: 'granted', granted: true, canAskAgain: true };
const denied = { status: 'denied', granted: false, canAskAgain: false };
const fixtures = () => ({
  getPermission: async () => granted,
  requestInitialPermission: async () => { throw Error('Already granted: do not ask again'); },
  list: async () => [{ id: 'recent' }, { id: 'cloud' }],
  resolve: async (asset: { id: string }) => ({
    localUri: asset.id === 'recent' ? 'file:///recent.jpeg' : null, width: 240, height: 160,
  }),
  isCurrent: () => true,
});
test('authorized recent photos load directly, excluding photos that are not local', async () => {
  assert.deepEqual(await loadCameraRecents(fixtures()), [
    { id: 'recent', uri: 'file:///recent.jpeg', width: 240, height: 160 },
  ]);
});
test('first camera use can ask once; denial leaves the separate system gallery available', async () => {
  let requests = 0;
  assert.deepEqual(await loadCameraRecents({
    ...fixtures(),
    getPermission: async () => ({ ...denied, status: 'undetermined', canAskAgain: true }),
    requestInitialPermission: async () => { requests++; return denied; },
    list: async () => { assert.fail('Photo list cannot load without consent'); },
  }), []);
  assert.equal(requests, 1);
  assert.deepEqual(await loadCameraRecents({ ...fixtures(), getPermission: async () => denied }), []);
});
test('photos are not shown if the camera has closed while they were loading', async () => {
  let visible = true;
  assert.deepEqual(await loadCameraRecents({
    ...fixtures(),
    isCurrent: () => visible,
    resolve: async () => { visible = false; return { localUri: 'file:///recent.jpeg', width: 240, height: 160 }; },
  }), []);
});
test('camera filmstrip does not require a second button and does not auto-send', () => {
  const screen = readFileSync('src/components/ChatCamera.tsx', 'utf8');
  assert.match(screen, /testID="chat-camera-recents"/);
  assert.match(screen, /testID="chat-camera-gallery"/);
  assert.match(screen, /shouldDownloadFromNetwork: false/);
  assert.match(screen, /onPress=\{\(\)=>void run\(\(\)=>onCaptured\(photo\)\)\}/);
  assert.doesNotMatch(screen, /Son fotoğrafları göster|chat-camera-show-recents/);
});
