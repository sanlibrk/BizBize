import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { decodeLocallyHiddenMessages } from '../lib/chatMessageMutation';
import { validChatReplyId } from '../lib/chatReply';
import { personalStickerScope } from '../lib/personalSticker';

const EMPTY_HIDDEN: ReadonlySet<string> = new Set();
export function useLocallyHiddenMessages(uid:string,pair:string|undefined,enabled:boolean) {
  const safe=enabled && pair && personalStickerScope(uid,pair);
  const key=safe ? 'bizbize.hidden-messages.v1.'+safe : undefined;
  const [stored,setStored]=useState<{key:string; ids:ReadonlySet<string>}>();
  const queue=useRef(Promise.resolve());
  useEffect(()=>{
    if (!key) return;
    let active=true;
    void queue.current.then(async()=>{
      const raw=await AsyncStorage.getItem(key);
      if (active) setStored({key,ids:new Set(decodeLocallyHiddenMessages(raw))});
    }).catch(()=>{if(active) setStored({key,ids:EMPTY_HIDDEN});});
    return ()=>{active=false;};
  },[key]);
  const hide=useCallback(async(id:string)=>{
    if (!key || !validChatReplyId(id)) throw new Error('Mesaj silinemedi.');
    const action=queue.current.then(async()=>{
      const prev=decodeLocallyHiddenMessages(await AsyncStorage.getItem(key));
      if (prev.length>=5000 && !prev.includes(id)) throw new Error('Mesaj silinemedi.');
      const ids=[...new Set([id,...prev])];
      await AsyncStorage.setItem(key,JSON.stringify(ids));
      setStored(current=>current?.key===key ? {key,ids:new Set(ids)} : current);
    });
    queue.current=action.catch(()=>{});
    return action;
  },[key]);
  return { hidden:stored && stored.key===key ? stored.ids : EMPTY_HIDDEN, hide, ready:!key || stored?.key===key };
}
