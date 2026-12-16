import { useCallback,useEffect,useRef,useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { decodeStarred, starredLimit } from '../lib/chatFinder';
import { validChatReplyId } from '../lib/chatReply';

const empty:ReadonlySet<string>=new Set();
export function useStarredChat(scope?:string) {
  const key=scope?'bizbize.starred.v1.'+scope:undefined;
  const [state,setState]=useState<{key:string; ids:ReadonlySet<string>}>();
  const writes=useRef(Promise.resolve());
  useEffect(()=>{
    if(!key)return;
    let live=true;
    void writes.current.then(()=>AsyncStorage.getItem(key))
      .then(raw=>{if(live)setState({key,ids:new Set(decodeStarred(raw))});})
      .catch(()=>{if(live)setState({key,ids:empty});});
    return()=>{live=false;};
  },[key]);
  const toggle=useCallback(async(id:string)=>{
    if(!key||!validChatReplyId(id))throw new Error('Star unavailable');
    const write=writes.current.then(async()=>{
      const before=decodeStarred(await AsyncStorage.getItem(key));
      const ids=before.includes(id)?before.filter(value=>value!==id):[id,...before].slice(0,starredLimit);
      await AsyncStorage.setItem(key,JSON.stringify(ids));
      setState(prev=>prev?.key===key?{key,ids:new Set(ids)}:prev);
    });
    writes.current=write.catch(()=>{});
    await write;
  },[key]);
  return {ids:state?.key===key?state?.ids??empty:empty,ready:!!key&&state?.key===key,toggle};
}
