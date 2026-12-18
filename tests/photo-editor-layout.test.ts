import test from 'node:test';
import assert from 'node:assert/strict';
import { photoCanvasSize } from '../src/lib/photoEditorLayout';

test('dikey iPhone çerçevesi fotoğrafı kırpmadan genişliğe oturtur', () => {
  assert.deepEqual(photoCanvasSize({width:390,height:640},{width:1200,height:1600}),{width:390,height:520});
});

test('yatay iPad çerçevesi dikey fotoğrafı yüksekliğe oturtur', () => {
  assert.deepEqual(photoCanvasSize({width:1024,height:600},{width:900,height:1200}),{width:450,height:600});
});

test('klavye veya araç açılıp alan kısalınca kırpılmış kare önizleme yeniden sığar', () => {
  assert.deepEqual(photoCanvasSize({width:400,height:180},{width:448,height:448}),{width:180,height:180});
});

test('ölçülmemiş veya geçersiz alan önizleme hesaplamasına taşmaz', () => {
  assert.deepEqual(photoCanvasSize({width:390,height:0},{width:1200,height:1600}),{width:0,height:0});
  assert.deepEqual(photoCanvasSize({width:NaN,height:500},{width:1200,height:1600}),{width:0,height:0});
});
