import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wallpaperFileName, wallpaperScope } from '../src/lib/chatWallpaper';
import { backgroundOptions, chatBackgroundLabels, wallpaperPattern } from '../src/lib/themePreferences';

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
