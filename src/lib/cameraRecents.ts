type RecentAccess = { granted: boolean; canAskAgain: boolean; status: string };
type Asset = { id: string };
type LocalPhoto = { localUri?: string | null; width: number; height: number };
type RecentSource = { id: string; uri: string; width: number; height: number };

export async function loadCameraRecents<T extends Asset>({
  getPermission, requestInitialPermission, list, resolve, isCurrent,
}: {
  getPermission: () => Promise<RecentAccess>;
  requestInitialPermission: () => Promise<RecentAccess | undefined>;
  list: () => Promise<T[]>;
  resolve: (asset: T) => Promise<LocalPhoto>;
  isCurrent: () => boolean;
}): Promise<RecentSource[]> {
  const current = await getPermission();
  if (!isCurrent()) return [];
  const permission = !current.granted && current.status === 'undetermined' && current.canAskAgain
    ? await requestInitialPermission() : current;
  if (!permission?.granted || !isCurrent()) return [];
  const assets = await list();
  if (!isCurrent()) return [];
  const photos = await Promise.all(assets.map(async asset => {
    try {
      const { localUri, width, height } = await resolve(asset);
      return localUri?.startsWith('file://') ? { id: asset.id, uri: localUri, width, height } : null;
    } catch { return null; }
  }));
  return isCurrent() ? photos.filter((photo): photo is RecentSource => photo !== null) : [];
}
