import assert from 'node:assert/strict';
import test from 'node:test';
import { decodePersonalStickerMetadata, encodePersonalStickerMetadata, personalStickerCategoryFor,
  personalStickerMetadataKey, personalStickerScope, personalStickerSelection } from '../src/lib/personalSticker';

const id = (n:number) => '176591000000'+n+'-12345678-abcd-1234-5678-00000000000'+n+'.jpg';
const a={name:id(1)},b={name:id(2)},c={name:id(3)},d={name:id(4)};
const files=[d,c,b,a];

test('Existing JPEGs with no metadata migrate in place to Uncategorized and All', () => {
  const legacy = decodePersonalStickerMetadata(null);
  assert.equal(personalStickerCategoryFor(a.name,legacy),'uncategorized');
  assert.deepEqual(personalStickerSelection(files,legacy,'all'),files);
  assert.deepEqual(personalStickerSelection(files,legacy,'uncategorized'),files);
  assert.deepEqual(personalStickerSelection(files,legacy,'recent'),[]);
});

test('New categorization and edits roundtrip without renaming a sticker file', () => {
  const first = decodePersonalStickerMetadata(encodePersonalStickerMetadata({[a.name]:{category:'fun'},[b.name]:{category:'affection'}},files.map(f=>f.name)));
  assert.deepEqual(personalStickerSelection(files,first,'fun'),[a]);
  assert.deepEqual(personalStickerSelection(files,first,'affection'),[b]);
  assert.deepEqual(personalStickerSelection(files,first,'uncategorized'),[d,c]);
  const after = decodePersonalStickerMetadata(encodePersonalStickerMetadata({...first,[a.name]:{category:'sad'}},files.map(f=>f.name)));
  assert.equal(personalStickerCategoryFor(a.name,after),'sad');
  assert.deepEqual(personalStickerSelection(files,after,'fun'),[]);
  assert.deepEqual(personalStickerSelection(files,after,'sad'),[a]);
});

test('Recents use successful send timestamp rather than creation and stale files are excluded', () => {
  const metadata = decodePersonalStickerMetadata(encodePersonalStickerMetadata({
    [a.name]:{category:'uncategorized',sentAt:220},[b.name]:{category:'fun',sentAt:100},[c.name]:{category:'daily'},
    [d.name]:{category:'sad',sentAt:300},
  },[a.name,b.name,c.name]));
  assert.deepEqual(personalStickerSelection([c,b,a],metadata,'recent'),[a,b]);
  assert.ok(!(d.name in metadata));
});

test('Metadata is scoped and rejects malformed leaf entries, categories and paths', () => {
  const first=personalStickerScope('a-user','ABCDEF112233')!;
  assert.notEqual(personalStickerMetadataKey(first),personalStickerMetadataKey(personalStickerScope('another','ABCDEF112233')!));
  assert.notEqual(personalStickerMetadataKey(first),personalStickerMetadataKey(personalStickerScope('a-user','ABCDEF332211')!));
  assert.throws(()=>personalStickerMetadataKey('123-a-user-ABCDEF112233'));
  assert.throws(()=>personalStickerMetadataKey('../a-user'));
  assert.deepEqual(decodePersonalStickerMetadata('[]'),{});
  const restored = decodePersonalStickerMetadata(JSON.stringify({version:1,stickers:{
    ['../'+a.name]:{category:'fun'},[b.name]:{category:'<bad>',sentAt:-1}, [c.name]:null,
    [d.name]:{category:'daily',sentAt:Number.MAX_SAFE_INTEGER},
  }}));
  assert.deepEqual(restored,{[b.name]:{category:'uncategorized'},[d.name]:{category:'daily'}});
});

test('A custom named category persists with stable ID and supports filtering', async () => {
  const { checkedCustomStickerCategory, decodePersonalStickerCatalog } = await import('../src/lib/personalSticker');
  const metaId='custom-e7567d9a-2eb9-4056-b722-51ad705f22b4';
  const category=checkedCustomStickerCategory(metaId,'  İç   şakalar  ',[]);
  assert.ok(category);
  assert.equal(category.name,'İç şakalar');
  const restored=decodePersonalStickerCatalog(encodePersonalStickerMetadata({[a.name]:{category:category.id,sentAt:15}},[a.name],[category]));
  assert.deepEqual(restored.categories,[category]);
  assert.deepEqual(personalStickerSelection([a,b],restored.stickers,category.id),[a]);
  assert.deepEqual(personalStickerSelection([a,b],restored.stickers,'recent'),[a]);
  assert.equal(decodePersonalStickerCatalog(null).categories.length,0);
});

test('Custom category IDs and names are validated and inaccessible labels fall back', async () => {
  const { checkedCustomStickerCategory, decodePersonalStickerCatalog } = await import('../src/lib/personalSticker');
  const customId='custom-e7567d9a-2eb9-4056-b722-51ad705f22b4',other='custom-e7567d9a-2eb9-4056-b722-51ad705f22b5';
  const category=checkedCustomStickerCategory(customId,'Anılar',[])!;
  assert.ok(category);
  for(const [id,name] of [['../bad','Notes'],[other,'ANILAR'],[other,'ALL'],[other,'Sakla\u202E'],[other,'x'.repeat(33)]])
    assert.equal(checkedCustomStickerCategory(id,name,[category]),undefined);
  const lost=decodePersonalStickerCatalog(JSON.stringify({version:1,categories:[{...category,name:'All'}],
     stickers:{[a.name]:{category:customId}}}));
  assert.equal(lost.categories.length,0);
  assert.equal(personalStickerCategoryFor(a.name,lost.stickers),'uncategorized');
});
