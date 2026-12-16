import { decode, encode } from 'base64-arraybuffer';
export const PROFILE_PHOTO_MAX = 40000;
export function sanitizeProfileJpeg(raw: string) {
  if (raw.length > 400000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) throw new Error('Profil fotoğrafı hazırlanamadı.');
  const bytes = new Uint8Array(decode(raw));
  if (bytes[0] !== 255 || bytes[1] !== 216) throw new Error('Profil fotoğrafı hazırlanamadı.');
  const output = [255, 216];
  for (let i = 2; i + 3 < bytes.length;) {
    const marker = bytes[i + 1];
    if (bytes[i] !== 255) break;
    const size = bytes[i + 2] * 256 + bytes[i + 3], end = i + size + 2;
    if (size < 2 || end > bytes.length) break;
    if (marker === 218) {
      // Re-encoding produces fresh JPEG scans; reject trailing bytes beyond the real image terminator.
      if (bytes.at(-2) !== 255 || bytes.at(-1) !== 217 || output.length + bytes.length - i > PROFILE_PHOTO_MAX)
        throw new Error('Profil fotoğrafı hazırlanamadı.');
      const clean = new Uint8Array(output.length + bytes.length - i);
      clean.set(output); clean.set(bytes.subarray(i), output.length);
      return encode(clean.buffer);
    }
    if (!(marker >= 224 && marker <= 239) && marker !== 254) output.push(...bytes.subarray(i, end));
    i = end;
  }
  throw new Error('Profil fotoğrafı hazırlanamadı.');
}
