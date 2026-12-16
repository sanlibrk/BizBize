export const MAX_PRIVATE_PHOTO_BYTES = 120_000;
export const MAX_PRIVATE_PHOTO_EDGE = 1024;
export const PHOTO_PLACEHOLDER = 'Fotoğraf';
export const MEMORY_PHOTO_PLACEHOLDER = 'Fotoğraflı anı';
export const privatePhotosEnabled = process.env.EXPO_PUBLIC_FIREBASE_PRIVATE_PHOTOS === '1';
export type PrivatePhoto = { bytes: Uint8Array; width: number; height: number };
export type PrivatePhotoRecord = {
  photo_bytes?: import('firebase/firestore').Bytes;
  photo_width?: number;
  photo_height?: number;
};

// Native re-encoding produces baseline JPEG. Remove all APP/COM segments (not only EXIF)
// and reject extra scans or any non-image data after the sole scan.
export function cleanPrivateJpeg(input: Uint8Array): PrivatePhoto | null {
  if (input.length < 24 || input[0] !== 255 || input[1] !== 216) return null;
  const out = new Uint8Array(input.length);
  out.set([255,216]); let used = 2, i = 2, width = 0, height = 0;
  while (i + 4 < input.length) {
    const mark = input[i + 1];
    if (input[i] !== 255) return null;
    const len = input[i + 2] * 256 + input[i + 3], end = i + 2 + len;
    if (len < 2 || end >= input.length) return null;
    if (mark === 0xc0) {
      if (len < 8 || width || input[i + 4] !== 8) return null;
      height = input[i + 5] * 256 + input[i + 6];
      width = input[i + 7] * 256 + input[i + 8];
      if (!width || !height || Math.max(width,height) > MAX_PRIVATE_PHOTO_EDGE) return null;
    }
    if (mark === 0xda) {
      if (!width || end + 2 >= input.length) return null;
      for (let scan = end; scan < input.length - 1; scan++) {
        if (input[scan] !== 255) continue;
        const marker = input[++scan];
        if (marker === 0xd9 && scan === input.length - 1) {
          out.set(input.subarray(i), used); used += input.length - i;
          return used <= MAX_PRIVATE_PHOTO_BYTES ? { bytes: out.slice(0,used), width, height } : null;
        }
        if (marker !== 0 && !(marker >= 0xd0 && marker <= 0xd7)) return null;
      }
      return null;
    }
    if (mark === 0xc0 || mark === 0xc4 || mark === 0xdb || mark === 0xdd) {
      out.set(input.subarray(i,end),used); used += end - i;
    } else if (!(mark >= 0xe0 && mark <= 0xef) && mark !== 0xfe) return null;
    i = end;
  }
  return null;
}

export function validPrivatePhoto(photo: PrivatePhoto): boolean {
  if (!(photo.bytes instanceof Uint8Array) || photo.bytes.length > MAX_PRIVATE_PHOTO_BYTES) return false;
  const clean = cleanPrivateJpeg(photo.bytes);
  return !!clean && clean.bytes.length === photo.bytes.length && clean.width === photo.width && clean.height === photo.height;
}
