import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { chatPhotoPreviewSize } from '../src/lib/chatPhotoPreview';

test('ordinary previews fit in a compact frame without requiring image cropping', () => {
  assert.deepEqual(chatPhotoPreviewSize(960, 540), {width:216, height:122});
  assert.deepEqual(chatPhotoPreviewSize(540, 960), {width:118, height:210});
  assert.deepEqual(chatPhotoPreviewSize(1, 1000), {width:88, height:210});
  assert.deepEqual(chatPhotoPreviewSize(1000, 1), {width:216, height:54});
  assert.deepEqual(chatPhotoPreviewSize(0, 0), {width:210, height:210});
});

test('view-once messages cannot fall back to an inline chat photo', () => {
  const home = readFileSync('src/screens/Home.tsx','utf8');
  assert.match(home,/photoControl=\{message\.view_once === true[\s\S]*?<ViewOncePhotoRow[\s\S]*?: undefined\s*: [^\n]*<PrivatePhotoView inChat /);
});
