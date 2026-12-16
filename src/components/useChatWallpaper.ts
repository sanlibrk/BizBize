import { useSyncExternalStore } from 'react';
import { Directory, File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { validPrivatePhoto, type PrivatePhoto } from '../lib/privatePhoto';
import { wallpaperFileName } from '../lib/chatWallpaper';

const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; };
const publish = () => listeners.forEach(fn=>fn());
const folder = (scope: string) => new Directory(Paths.cache,'bizbize-wallpaper-v1',scope);
const saved = (dir: Directory) => !dir.exists ? [] : dir.list()
  .filter((entry):entry is File=>entry instanceof File && wallpaperFileName.test(entry.name) && entry.size>0);
const pathFor = (scope?: string) => {
  if (!scope) return undefined;
  try { return saved(folder(scope)).sort((a,b)=>(b.modificationTime??0)-(a.modificationTime??0))[0]?.uri; } catch { return undefined; }
};
export function useChatWallpaper(scope?: string) {
  return useSyncExternalStore(subscribe,()=>pathFor(scope),()=>undefined);
}
export function setChatWallpaper(scope: string, photo?: PrivatePhoto) {
  const dir=folder(scope);
  if (!photo) {
    for (const item of saved(dir)) item.delete();
  } else {
    if (!validPrivatePhoto(photo)) throw new Error('Invalid wallpaper');
    dir.create({idempotent:true,intermediates:true});
    const file=new File(dir,randomUUID()+'.jpg');
    try { file.create(); file.write(photo.bytes); }
    catch (error) { try { if (file.exists) file.delete(); } catch { /* OS cache */ } throw error; }
    for (const entry of saved(dir)) {
      if (entry.uri!==file.uri) { try { entry.delete(); } catch { /* OS cache */ } }
    }
  }
  publish();
}
