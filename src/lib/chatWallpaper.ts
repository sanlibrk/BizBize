export function wallpaperScope(user: string, pair: string | null | undefined, preview: boolean) {
  return !preview && /^[\w-]{1,128}$/.test(user) && typeof pair === 'string' && /^[A-F0-9]{12}$/.test(pair)
    ? user.length+'-'+user+'-'+pair : undefined;
}
export const wallpaperFileName = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;
