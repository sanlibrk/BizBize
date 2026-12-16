import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSticker } from '../src/lib/photoStickers';
test('photo sticker drags and scaling stay within renderer contract',()=>{
 const sticker={id:1,art:'rex' as const,x:.4,y:.7,scale:.26};
 assert.deepEqual(normalizeSticker(sticker),sticker);
 assert.deepEqual(normalizeSticker({...sticker,x:-2,y:5,scale:10}),{...sticker,x:0,y:1,scale:.55});
 assert.deepEqual(normalizeSticker({...sticker,x:NaN,y:Infinity,scale:-1}),{...sticker,x:.5,y:.5,scale:.12});
});
