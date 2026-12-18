export const PHOTO_CAPTION_LIMIT = 240;
export const photoCaptionEnabled = process.env.EXPO_PUBLIC_BIZBIZE_PHOTO_CAPTION === '1';

export function trimPhotoCaption(value: string) {
  return value.trim();
}
