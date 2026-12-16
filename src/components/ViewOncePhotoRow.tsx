import { useEffect,useRef,useState } from 'react';
import { Alert,AppState,Pressable,Text } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { useColors } from './AppearanceProvider';
import { useTranslation } from '../i18n/provider';
import { cancelOncePhoto,oncePhotoAvailable,openOncePhoto } from '../lib/viewOncePhoto';

export function ViewOncePhotoRow({id,pairId,viewer,sender,openedAt,expiresAt,expired}:{
 id:string;pairId:string;viewer:string;sender:string;openedAt?:string;expiresAt?:string;expired?:true;
}) {
  const {t}=useTranslation();
  const C=useColors();
  const [pending,setPending]=useState(false);
  const [attempted,setAttempted]=useState(false);
  const inFlight=useRef<string|undefined>(undefined);
  useEffect(()=>{
    const cancel=()=>{
      if(inFlight.current)cancelOncePhoto(inFlight.current);
      inFlight.current=undefined;
    };
    const sub=AppState.addEventListener('change',state=>{if(state!=='active')cancel();});
    return ()=>{sub.remove();cancel();};
  },[]);
  const end=Date.parse(expiresAt??'');
  const [elapsedEnd,setElapsedEnd]=useState<number>();
  useEffect(()=>{
    if(!Number.isFinite(end))return;
    const delay=Math.max(0,end-Date.now());
    const timer=setTimeout(()=>setElapsedEnd(end),delay);
    return ()=>clearTimeout(timer);
  },[end]);
  const timeExpired=expired===true||elapsedEnd===end;
  const isSender=viewer===sender;
  const canOpen=oncePhotoAvailable()&&!isSender&&!openedAt&&!timeExpired&&Number.isFinite(end)&&!attempted&&!pending;
  if(!canOpen) {
    const label=openedAt?t('Görüntülendi'):timeExpired?t('Süresi doldu'):
      isSender?t('Bir kez görüntülenebilir'):attempted?
        t('Yeniden açılamıyor'):t('Tek seferlik fotoğraf bu sürümde açılamıyor');
    return <Text style={{color:C.muted,paddingHorizontal:12,paddingBottom:8}}>{label}</Text>;
  }
  const open=async()=>{
    if(inFlight.current||AppState.currentState!=='active'||end<=Date.now())return;
    const attempt=randomUUID();
    inFlight.current=attempt;setPending(true);setAttempted(true);
    try {await openOncePhoto(viewer,pairId,id,attempt,()=>inFlight.current===attempt&&AppState.currentState==='active');}
    catch {if(inFlight.current===attempt)Alert.alert(t('Fotoğraf açılamadı veya artık kullanılabilir değil.'));}
    finally {if(inFlight.current===attempt)setPending(false);}
  };
  return <Pressable accessibilityRole="button" testID="view-once-open" onPress={()=>void open()} style={{minHeight:44,justifyContent:'center',paddingHorizontal:12}}>
    <Text style={{color:C.pink}}>{t('Bir kez görüntüle')}</Text>
  </Pressable>;
}
