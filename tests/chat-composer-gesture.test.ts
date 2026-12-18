import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createComposerDismissGesture, isComposerDismissDrag } from '../src/lib/chatComposerGesture';

test('the keyboard edge dismisses from a one-finger downward drag', () => {
  assert.equal(isComposerDismissDrag({dx:2,dy:13,numberActiveTouches:1}), true);
  for (const [dx,dy,numberActiveTouches] of [[0,9,1],[4,22,2],[24,13,1],[0,-24,1],[0,0,1]]) {
    assert.equal(isComposerDismissDrag({dx,dy,numberActiveTouches}), false);
  }
});

test('last actual keyboard height starts compact, capped to preserve chat and adapted to landscape', async () => {
  const {stickerPanelHeights}=await import('../src/lib/chatComposerGesture');
  assert.deepEqual(stickerPanelHeights(812,303),{compact:303,expanded:552});
  assert.deepEqual(stickerPanelHeights(568,391),{compact:295,expanded:386});
  assert.deepEqual(stickerPanelHeights(375,291),{compact:195,expanded:255});
  assert.deepEqual(stickerPanelHeights(800,0),{compact:296,expanded:544});
  assert.deepEqual(stickerPanelHeights(1180,390),{compact:390,expanded:802});
});

test('handle allows vertical single-touch resizing, not sideways and multi-finger drags', async()=>{
  const {isStickerPanelDrag,stickerPanelHeights,stickerPanelDragHeight,finishStickerPanelDrag}=await import('../src/lib/chatComposerGesture');
  const h=stickerPanelHeights(812,303);
  assert.equal(isStickerPanelDrag({dx:1,dy:-10,numberActiveTouches:1}),true);
  assert.equal(isStickerPanelDrag({dx:24,dy:12,numberActiveTouches:1}),false);
  assert.equal(isStickerPanelDrag({dx:1,dy:18,numberActiveTouches:2}),false);
  assert.equal(stickerPanelDragHeight('compact',-52,h),355);
  assert.equal(stickerPanelDragHeight('compact',1000,h),265);
  assert.equal(finishStickerPanelDrag('compact',-42,h),'expanded');
  assert.equal(finishStickerPanelDrag('expanded',45,h),'compact');
  assert.equal(finishStickerPanelDrag('compact',45,h),'dismiss');
  assert.equal(finishStickerPanelDrag('expanded',310,h),'dismiss');
});

test('opening touch is not a drag even after a keyboard frame moves the composer', () => {
  const drag = createComposerDismissGesture();
  const downward = {dx:2,dy:24,numberActiveTouches:1};
  drag.begin(false,1);
  assert.equal(drag.shouldCapture(downward), false);
  drag.end();
  assert.equal(drag.shouldCapture(downward), false);
  drag.begin(true,1);
  assert.equal(drag.shouldCapture({dx:0,dy:0,numberActiveTouches:1}), false);
  assert.equal(drag.shouldCapture(downward), true);
  drag.end();
  assert.equal(drag.shouldCapture(downward), false);
});

test('an added finger disarms dismissal until a new intentional touch', () => {
  const drag = createComposerDismissGesture();
  drag.begin(true,1);
  assert.equal(drag.shouldCapture({dx:0,dy:25,numberActiveTouches:2}), false);
  assert.equal(drag.shouldCapture({dx:0,dy:35,numberActiveTouches:1}), false);
});
