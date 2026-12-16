import test from 'node:test';
import assert from 'node:assert/strict';
import { extendInk, MAX_INK_POINTS, normalizedInkPoint, type InkStroke } from '../src/lib/photoInk';

test('pen points are normalized against the rendered crop and clamped', () => {
  assert.deepEqual(normalizedInkPoint(30,50,120,100), {x:.25,y:.5});
  assert.deepEqual(normalizedInkPoint(-12,500,120,100), {x:0,y:1});
  assert.equal(normalizedInkPoint(0,0,0,100), null);
  assert.equal(normalizedInkPoint(NaN,0,100,100), null);
});

test('ink retains tap dots, avoids tiny duplicate points and is bounded', () => {
  let stroke:InkStroke={color:'#000000',points:[{x:.5,y:.5}]};
  assert.equal(extendInk(stroke,{x:.501,y:.5}),stroke);
  for(let i=0;i<200;i++) stroke=extendInk(stroke,{x:i%2,y:.6});
  assert.equal(stroke.points.length,MAX_INK_POINTS);
  assert.deepEqual(stroke.points[0],{x:.5,y:.5});
});
