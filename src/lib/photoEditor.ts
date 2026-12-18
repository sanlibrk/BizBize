import { requireOptionalNativeModule } from 'expo-modules-core';
import { illustratedStickerImages } from './illustratedStickerImages';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { encode, decode } from 'base64-arraybuffer';
import { cleanPrivateJpeg, type PrivatePhoto } from './privatePhoto';
import type { InkStroke } from './photoInk';
import { normalizeSticker, MAX_PHOTO_STICKERS, type PhotoSticker } from './photoStickers';
export const photoStickerSources:Readonly<Record<string,number>> = {...illustratedStickerImages,rex: require('../../assets/pair-avatars/rex.png'), teddy: require('../../assets/pair-avatars/teddy.png')} as const;
async function bakeStickerInputs(stickers:readonly PhotoSticker[]) {
  if(stickers.length>MAX_PHOTO_STICKERS)throw new Error('Too many stickers');
  const arts:Partial<Record<PhotoSticker['art'],string>>={};
  for (const key of new Set(stickers.map(s=>s.art))) {
    const bundled=photoStickerSources[key];
    if(typeof bundled!=='number')throw new Error('Unknown sticker');
    const asset=await Asset.fromModule(bundled).downloadAsync();
    if(!asset.localUri?.startsWith('file://'))throw new Error('Sticker is not local');
    const file=new File(asset.localUri);
    if(!file.size||file.size>160_000)throw new Error('Sticker exceeds asset size');
    arts[key]=await file.base64();
  }
  return JSON.stringify({placements:stickers.map(normalizeSticker),arts});
}
type Engine = { render(data:string, ratio:number, edge:number, caption:string, placement:string,ink:string,stickers:string,zoom:number):Promise<string> };
const engine = requireOptionalNativeModule<Engine>('BizPhotoEditor');
export const photoEditorAvailable = Boolean(engine);
export type PhotoEdit = { ratio: 0|0.75|1|1.3333333333333333; edge:192|224|320|448|480|720|1024; zoom?:1|1.25|1.6; caption:string; placement:'top'|'center'|'bottom' };
export const initialPhotoEdit: PhotoEdit = {ratio:0,edge:1024,caption:'',placement:'bottom'};
export async function editPrivatePhoto(photo:PrivatePhoto, edit:PhotoEdit, ink:readonly InkStroke[]=[], stickers:readonly PhotoSticker[]=[]):Promise<PrivatePhoto> {
  const caption=edit.caption.trim().slice(0,120);
  if ((edit.ratio===0 || (edit.ratio===1 && photo.width===photo.height)) && edit.edge>=Math.max(photo.width,photo.height) && (edit.zoom??1)===1 && !caption && !ink.length && !stickers.length) return photo;
  if (!engine) throw new Error('Photo editor unavailable');
  const output=await engine.render(encode(Uint8Array.from(photo.bytes).buffer),edit.ratio,edit.edge,caption,edit.placement,JSON.stringify(ink), await bakeStickerInputs(stickers),edit.zoom??1);
  const safe=cleanPrivateJpeg(new Uint8Array(decode(output)));
  if (!safe) throw new Error('Invalid photo editor output');
  return safe;
}
