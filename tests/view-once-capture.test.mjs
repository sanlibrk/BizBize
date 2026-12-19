import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const source = read('../modules/biz-photo-editor/ios/OncePhotoTransport.swift');
const module = read('../modules/biz-photo-editor/ios/BizPhotoEditorModule.swift');

test('native view-once photos use only the protected, memory-only media surface', () => {
  const configuration = source.indexOf('display.preventsCapture = true');
  const enqueue = source.indexOf('.enqueue(item)');
  assert.ok(configuration >= 0 && enqueue > configuration);
  assert.match(source, /layerClass: AnyClass \{ AVSampleBufferDisplayLayer.self \}/);
  assert.match(source, /CMSampleBufferCreateReadyWithImageBuffer/);
  assert.doesNotMatch(source, /UIImageView|isSecureTextEntry|userDidTakeScreenshotNotification/);
  assert.match(module, /let viewer = OncePhotoViewer\(image\)\s+else \{ throw OncePhotoTransport.Failure.unavailable \}/);
});

test('dismissal and backgrounding discard the protected frame, without enabling the feature', () => {
  assert.match(source, /willResignActiveNotification/);
  assert.match(source, /viewWillDisappear\(_ animated: Bool\)[\s\S]*?clearPhoto\(\)/);
  assert.match(source, /purgeAndDismiss\(\) \{\s+clearPhoto\(\)/);
  assert.match(source, /removingDisplayedImage: true/);
  assert.match(source, /flushAndRemoveImage\(\)/);
  assert.match(source, /approvedOrigins: Set<String> = \[\]/);
});
