import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { decodeStickerHistory, rememberSticker } from '../lib/chatStickers';

export function useStickerHistory(scope: string, persist: boolean) {
  const [history,setHistory] = useState<{ scope: string; ids: string[] }>(() => ({scope,ids:[]}));
  const current = useRef({ scope, ids:[] as string[], revision:0 });
  const queued = useRef(Promise.resolve());
  const key = 'bizbize.sticker-history.v1.' + scope;
  useEffect(() => {
    current.current = {scope,ids:[],revision:0};
    if (!persist) return;
    let active = true;
    void queued.current.then(() => AsyncStorage.getItem(key)).then(value => {
      if (!active || current.current.scope !== scope) return;
      const saved = decodeStickerHistory(value);
      const ids = [...new Set([...current.current.ids,...saved])].slice(0,12);
      current.current.ids = ids;
      setHistory({scope,ids});
      if (current.current.revision) queued.current = queued.current.then(() => AsyncStorage.setItem(key,JSON.stringify(ids))).catch(() => {});
    }).catch(() => {});
    return () => { active = false; };
  },[key,persist,scope]);
  const record = useCallback((id: string) => {
    const state = current.current;
    if (state.scope !== scope) return;
    const ids = rememberSticker(state.ids,id);
    state.ids = ids;
    state.revision++;
    setHistory({scope,ids});
    if (persist) queued.current = queued.current.then(() => AsyncStorage.setItem(key,JSON.stringify(ids))).catch(() => {});
  },[key,persist,scope]);
  return { recent:history.scope === scope ? history.ids : [], record };
}
