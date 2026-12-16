export type PhotoStickerArt='rex'|'teddy'|`rt-${number}`;
export type PhotoSticker={ id:number; art:PhotoStickerArt; x:number; y:number; scale:number };
export const MAX_PHOTO_STICKERS=8;
export const normalizeSticker=(s:PhotoSticker):PhotoSticker=>({
  ...s,
  x:Math.max(0,Math.min(1,Number.isFinite(s.x)?s.x:.5)),
  y:Math.max(0,Math.min(1,Number.isFinite(s.y)?s.y:.5)),
  scale:Math.max(.12,Math.min(.55,Number.isFinite(s.scale)?s.scale:.26)),
});
