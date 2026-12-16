// Only used for an exact private text message after the receiving device opts in.
// It never accepts sender-supplied notification payloads or attachment bytes.
const strip = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;
export const MAX_PREVIEW_CODEPOINTS = 96;
export const MAX_PREVIEW_BYTES = 320;
export function notificationPreview(text) {
  if (typeof text !== 'string' || text.length > 4_000) return undefined;
  const line = text.replace(strip,' ').replace(/\s+/gu,' ').trim();
  if (!line) return undefined;
  const points = Array.from(line);
  const encoder = new TextEncoder();
  const prefix = [];
  let size = 0;
  for (const point of points) {
    const next = encoder.encode(point).length;
    if (prefix.length >= MAX_PREVIEW_CODEPOINTS-1 || size + next > MAX_PREVIEW_BYTES-3) break;
    prefix.push(point);
    size += next;
  }
  return prefix.length === points.length ? line : prefix.join('').trimEnd()+'…';
}
