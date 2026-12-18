import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import * as Media from 'expo-media-library/legacy';
import { Image as ImageIcon, RefreshCw, X, Zap, ZapOff, ZoomIn } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from '../i18n/provider';

type PhotoSource = { uri:string; width:number; height:number };
type RecentPhoto = PhotoSource & { id:string };

export function ChatCamera({onClose,onGallery,onCaptured}:{
  onClose:()=>void; onGallery:()=>Promise<void>; onCaptured:(source:PhotoSource)=>Promise<void>;
}) {
  const {t} = useTranslation();
  const [permission,requestPermission] = useCameraPermissions();
  const [foreground,setForeground] = useState(!AppState.currentState || AppState.currentState==='active');
  const [facing,setFacing] = useState<CameraType>('back');
  const [flash,setFlash] = useState(false);
  const [zoomed,setZoomed] = useState(false);
  const [ready,setReady] = useState(false);
  const [cameraError,setCameraError] = useState(false);
  const [recent,setRecent] = useState<RecentPhoto[]>();
  const [busy,setBusy] = useState(false);
  const [galleryOpen,setGalleryOpen] = useState(false);
  const ref = useRef<CameraView>(null);
  const locked = useRef(false);
  const mounted = useRef(true);
  const allowed = permission?.granted === true;
  useEffect(()=>{
    mounted.current=true;
    const listener=AppState.addEventListener('change', state=>{
      const active=state==='active';
      setForeground(active);
      if (!active) { setReady(false); setRecent(undefined); }
    });
    return ()=>{mounted.current=false;listener.remove();};
  },[]);
  const run = async (action:()=>Promise<void>, error='Fotoğraf hazırlanamadı.') => {
    if (locked.current) return;
    locked.current=true;setBusy(true);
    try { await action(); }
    catch { if (mounted.current) Alert.alert(t(error)); }
    finally { locked.current=false;if(mounted.current)setBusy(false); }
  };
  const cameraPermission=()=>void run(async()=>{
    if (permission?.canAskAgain === false) await Linking.openSettings(); else await requestPermission();
  },'Kamera açılamadı.');
  const capture=()=>void run(async()=>{
    if (!ready || !foreground) return;
    const photo=await ref.current?.takePictureAsync({quality:.86,exif:false,skipProcessing:false});
    if (photo) await onCaptured(photo);
  },'Fotoğraf çekilemedi.');
  const openGallery=async()=>{
    setReady(false);setGalleryOpen(true);
    try { await onGallery(); }
    finally { if (mounted.current) setGalleryOpen(false); }
  };
  const selectFromGallery = () => { void run(openGallery); };
  const showRecent=()=>void run(async()=>{
    // Only after the explicit Photos shortcut; without permission the system picker still works.
    const existing=await Media.getPermissionsAsync();
    const access=existing.granted ? existing : existing.canAskAgain ? await Media.requestPermissionsAsync() : existing;
    if (!access.granted) { await openGallery(); return; }
    const page=await Media.getAssetsAsync({first:8,mediaType:Media.MediaType.photo,sortBy:[[Media.SortBy.creationTime,false]]});
    const result=await Promise.all(page.assets.map(async asset=>{
      try {
        const info=await Media.getAssetInfoAsync(asset,{shouldDownloadFromNetwork:false});
        return info.localUri?.startsWith('file://') ? {id:asset.id,uri:info.localUri,width:info.width,height:info.height} : null;
      } catch { return null; }
    }));
    if(mounted.current && (!AppState.currentState || AppState.currentState==='active')) {
      setRecent(result.filter((item): item is RecentPhoto => item !== null));
    }
  });
  const button=(label:string,body:React.ReactNode,action:()=>void,id:string,disabled=busy,selected=false)=>
    <Pressable accessibilityRole="button" accessibilityLabel={t(label)} testID={id} onPress={action}
      disabled={disabled} accessibilityState={{disabled,selected}} style={[styles.control,disabled&&styles.disabled]}>
      {body}
    </Pressable>;
  return <SafeAreaView edges={['bottom','left','right']} style={styles.screen} accessibilityViewIsModal testID="chat-camera">
    <View style={styles.surface}>
      {foreground && allowed && !cameraError && !galleryOpen && <CameraView key={facing} ref={ref} style={StyleSheet.absoluteFill}
        facing={facing} flash={flash && facing==='back' ? 'on' : 'off'} zoom={zoomed ? .15 : 0}
        onCameraReady={()=>setReady(true)} onMountError={()=>{setReady(false);setCameraError(true);}} />}
      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.top}>
        {button('Vazgeç',<X color="white" size={24}/>,onClose,'chat-camera-close')}
      </SafeAreaView>
      {(!allowed || cameraError) && <View style={styles.empty}>
        <Text style={styles.text}>{t(cameraError?'Kamera açılamadı.':'Fotoğraf çekmek için kamera izni gerekiyor.')}</Text>
        {!cameraError && <Pressable accessibilityRole="button" onPress={cameraPermission} disabled={busy} style={styles.shortcut}>
          <Text style={styles.text}>{t(permission?.canAskAgain===false?'Ayarları aç':'Kamera izni ver')}</Text>
        </Pressable>}
      </View>}
      <View style={styles.controls}>
        {recent?.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.recents} testID="chat-camera-recents">
          {recent.map((photo,index)=><Pressable key={photo.id} accessibilityRole="button" disabled={busy}
            accessibilityLabel={t('Son fotoğraf {0}',index+1)} onPress={()=>void run(()=>onCaptured(photo))}>
            <Image source={{uri:photo.uri}} style={styles.thumbnail}/>
          </Pressable>)}
        </ScrollView> : <Pressable accessibilityRole="button" disabled={busy || !!recent} testID="chat-camera-show-recents"
          onPress={()=>void showRecent()} style={styles.shortcut}>
          <Text style={styles.text}>{t(recent ? 'Yerel fotoğraf bulunamadı' : 'Son fotoğrafları göster')}</Text>
        </Pressable>}
        <View style={styles.controlRow}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Galeriden seç')}
            accessibilityState={{disabled:busy}} testID="chat-camera-gallery" onPress={selectFromGallery}
            disabled={busy} style={[styles.control,busy&&styles.disabled]}>
            <ImageIcon color="white" size={22}/>
          </Pressable>
          {allowed&&!cameraError&&button('Flaş',flash?<Zap color="white" size={22}/>:<ZapOff color="white" size={22}/>,
            ()=>setFlash(value=>!value),'chat-camera-flash',busy||facing!=='back',flash&&facing==='back')}
          <Pressable testID="chat-camera-capture" accessibilityRole="button" accessibilityLabel={t('Fotoğraf çek')}
            accessibilityState={{disabled:!ready||busy,busy}} disabled={!ready||busy}
            onPress={capture} style={[styles.shutter,!ready&&styles.disabled]}>
            {busy?<ActivityIndicator color="white"/>:<View style={styles.shutterFill}/>}
          </Pressable>
          {allowed&&!cameraError&&button('Yakınlaştır',<ZoomIn color="white" size={22}/>,
            ()=>setZoomed(value=>!value),'chat-camera-zoom',busy,zoomed)}
          {allowed&&!cameraError&&button('Kamerayı çevir',<RefreshCw color="white" size={22}/>,()=>{
            setReady(false);setZoomed(false);setFacing(value=>value==='back'?'front':'back');
          },'chat-camera-flip')}
        </View>
      </View>
    </View>
    <Text style={styles.mode}>{t('Fotoğraf')}</Text>
  </SafeAreaView>;
}
const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#0C0B0D'},
  surface:{flex:1,overflow:'hidden',backgroundColor:'#151416'},
  top:{position:'absolute',left:12,top:0,paddingTop:10,zIndex:2},
  control:{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:'#151419AF'},
  disabled:{opacity:.48},
  empty:{position:'absolute',top:0,bottom:0,left:0,right:0,alignItems:'center',justifyContent:'center',gap:10,padding:30},
  controls:{position:'absolute',left:0,right:0,bottom:0,gap:12,paddingTop:4,paddingBottom:14,backgroundColor:'#14121633'},
  controlRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-evenly',width:'100%',maxWidth:560,alignSelf:'center'},
  shutter:{width:74,height:74,borderRadius:37,borderWidth:4,borderColor:'white',alignItems:'center',justifyContent:'center',backgroundColor:'#15141970'},
  shutterFill:{width:60,height:60,borderRadius:30,backgroundColor:'white'},
  mode:{color:'#F1BD66',fontWeight:'700',textAlign:'center',paddingVertical:12},
  text:{color:'white',textAlign:'center'},
  shortcut:{alignSelf:'center',paddingHorizontal:14,minHeight:44,justifyContent:'center',borderRadius:22,backgroundColor:'#151419B0'},
  recents:{gap:3,paddingHorizontal:6},
  thumbnail:{width:73,height:73,borderRadius:4},
});
