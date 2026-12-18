import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wallpaperFileName, wallpaperScope } from '../src/lib/chatWallpaper';
import { backgroundOptions, chatBackgroundLabels, chatBackgrounds, darkColors, lightColors, wallpaperAlpha, wallpaperArt, wallpaperPattern } from '../src/lib/themePreferences';

test('Eleven built-ins include plain, romantic hearts and two different mascot backgrounds', () => {
  assert.equal(backgroundOptions.length,11);
  assert.equal(new Set(Object.values(chatBackgroundLabels)).size,11);
  assert.equal(wallpaperPattern('default'),'plain');
  assert.equal(wallpaperPattern('rose'),'hearts');
  assert.deepEqual(backgroundOptions.filter(id=>wallpaperPattern(id)==='mascots'),['peach','plum']);
});
test('Personal wallpaper scope separates accounts, conversations and demo mode', () => {
  const pair='ABCDEF123456';
  const a=wallpaperScope('alice',pair,false);
  assert.ok(a);
  assert.notEqual(a,wallpaperScope('bob',pair,false));
  assert.notEqual(a,wallpaperScope('alice','BACDEF123456',false));
  assert.equal(wallpaperScope('alice',pair,true),undefined);
  assert.equal(wallpaperScope('alice',null,false),undefined);
  assert.equal(wallpaperScope('../alice',pair,false),undefined);
  assert.equal(wallpaperScope('alice','../../photo',false),undefined);
  assert.ok(wallpaperFileName.test('a3b62bef-a172-4a0d-954f-4599db751917.jpg'));
  assert.ok(!wallpaperFileName.test('../a3b62bef-a172-4a0d-954f-4599db751917.jpg'));
});
test('every non-plain wallpaper has unique artwork instead of a repeated dot pattern', () => {
  const decorated = backgroundOptions.filter(id => id!=='default');
  assert.deepEqual(Object.keys(wallpaperArt).sort(), [...decorated].sort());
  assert.equal(new Set(Object.values(wallpaperArt).map(art=>art.field)).size, decorated.length);
  assert.equal(new Set(Object.values(wallpaperArt).map(art=>art.contour)).size, decorated.length);
  assert.ok(decorated.every(id=>['art','hearts','mascots'].includes(wallpaperPattern(id))));
});
test('wallpaper fields preserve 4.5:1 contrast for primary text in both modes', () => {
  const rgb = (color:string) => [1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const luminance = (channels:number[]) => channels
    .map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((sum, value, i)=>sum + value * [.2126,.7152,.0722][i],0);
  for(const [mode, colors] of [['light',lightColors],['dark',darkColors]] as const) {
    const foreground=luminance(rgb(colors.ink));
    for(const id of backgroundOptions) {
      const [base,accent]=chatBackgrounds[id][mode].map(rgb);
      const alpha=wallpaperAlpha[mode].field, line=wallpaperAlpha[mode].contour;
      const decorated=base.map((v,i)=>((1-alpha)*v + alpha*accent[i])*(1-line) + line*accent[i]);
      const background=luminance(decorated);
      assert.ok((Math.max(foreground,background)+.05)/(Math.min(foreground,background)+.05)>=4.5,[mode,id].join(' '));
    }
  }
});
