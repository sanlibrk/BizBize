export function chatPhotoPreviewSize(width: number, height: number) {
  const ratio = Number.isFinite(width / height) && width > 0 && height > 0 ? width / height : 1;
  const scale = Math.min(216 / ratio, 210);
  return { width: Math.max(88, Math.round(ratio * scale)), height: Math.max(54, Math.round(scale)) };
}
