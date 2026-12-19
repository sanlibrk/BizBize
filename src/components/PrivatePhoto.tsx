import { chatPhotoPreviewSize } from '../lib/chatPhotoPreview';
import { ViewOnceUnavailable } from './ViewOnceUnavailable';
import { choosePhotoSender, type ViewOnceSeconds } from '../lib/viewOncePresentation';
import { useColors } from './AppearanceProvider';
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Image, Keyboard, Modal, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Camera, ImageIcon } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File, Paths } from 'expo-file-system';
import { encode, decode } from 'base64-arraybuffer';
import { useTranslation } from '../i18n/provider';
import { cleanPrivateJpeg, MAX_PRIVATE_PHOTO_EDGE, type PrivatePhoto, type PrivatePhotoRecord, validPrivatePhoto } from '../lib/privatePhoto';
import { PROFILE_PHOTO_MAX } from '../lib/profilePhoto';
import { PERSONAL_STICKER_EDGE } from '../lib/personalSticker';
import { Button } from './ui';
import { ChatPhotoEditor } from './ChatPhotoEditor';
import { ChatCamera } from './ChatCamera';
import { photoEditorAvailable } from '../lib/photoEditor';

import { photoSession, type PhotoMode } from '../lib/photoSession';
type Square = false | true | 'profile';
export async function pickPhoto(kind:'gallery'|'camera', forSticker:Square = false) {
  if (kind === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return 'denied';
  const select = kind === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await select({ mediaTypes:['images'], allowsEditing:!!forSticker, aspect:forSticker ? [1,1] : undefined, exif:false });
  if (result.canceled) return undefined;
  return photoFromSource(result.assets[0], forSticker);
}

export async function photoFromSource(source: {uri:string;width:number;height:number} | undefined, forSticker:Square = false) {
  if (!source?.uri || !source.width || !source.height) throw new Error('Invalid image');
  try {
  for (const [edge, quality] of (forSticker === 'profile' ? [[192,.7],[192,.55],[160,.45]] : forSticker ? [[PERSONAL_STICKER_EDGE,.78],[320,.70],[240,.62]] : [[MAX_PRIVATE_PHOTO_EDGE,.74],[900,.62],[720,.55],[560,.45]])) {
    const context = ImageManipulator.manipulate(source.uri);
    let rendered: Awaited<ReturnType<typeof context.renderAsync>> | undefined;
    const square = Math.min(source.width, source.height);
    if (forSticker && source.width !== source.height) context.crop({
      originX:Math.floor((source.width-square)/2), originY:Math.floor((source.height-square)/2), width:square, height:square,
    });
    const width = forSticker ? square : source.width, height = forSticker ? square : source.height;
    const scale = Math.min(1, edge / Math.max(width,height));
    if (scale < 1) context.resize({ width:Math.max(1,Math.round(width*scale)), height:Math.max(1,Math.round(height*scale)) });
    try {
      rendered = await context.renderAsync();
      const jpeg = await rendered.saveAsync({ format:SaveFormat.JPEG, compress:quality, base64:true });
      try { if (jpeg.uri.startsWith('file://')) new File(jpeg.uri).delete(); } catch { /* OS cache */ }
      const clean = jpeg.base64 && cleanPrivateJpeg(new Uint8Array(decode(jpeg.base64)));
      if (clean && (forSticker !== 'profile' || clean.bytes.length <= PROFILE_PHOTO_MAX)) return clean;
    } finally { rendered?.release(); context.release(); }
  }
  throw new Error('Image compression could not meet bounds');
  } finally {
    // Picker copies under our cache can be cleaned without touching a library original.
    const prefix = Paths.cache.uri.replace(/\/?$/, '/');
    if (source.uri.startsWith(prefix)) {
      try { new File(source.uri).delete(); } catch { /* OS cache */ }
    }
  }
}
export const uriFor = (photo: PrivatePhoto): string | undefined =>
  validPrivatePhoto(photo) ? 'data:image/jpeg;base64,'+encode(Uint8Array.from(photo.bytes).buffer) : undefined;

export function PrivatePhotoPicker({ add, camera, onSelect, onSelectOnce, showViewOnce = false, disabled, mode = add ? 'memory' : 'chat', trigger, requestOpen, canOpen, stretchTrigger }: {
  add?: boolean; camera?:boolean; mode?:PhotoMode; trigger?: (open:()=>void) => React.ReactNode; requestOpen?:number; canOpen?:()=>boolean; stretchTrigger?:boolean; disabled?: boolean; onSelect: (photo: PrivatePhoto, caption?: string) => Promise<void>; onSelectOnce?: (photo: PrivatePhoto, seconds: ViewOnceSeconds) => Promise<void>; showViewOnce?: boolean;
}) {
  const C = useColors();

  const { t } = useTranslation();
  const {square,chatControls}=photoSession(mode);
  const [chooser,setChooser] = useState(false);
  const chooserSelection = useRef<'gallery'|'camera'|undefined>(undefined);
  const [cameraOpen,setCameraOpen] = useState(false);
  const [draft,setDraft] = useState<PrivatePhoto>();
  const [busy,setBusy] = useState(false);
  const active = useRef(true), lock = useRef(false), editorOperation = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const choose = async (kind:'gallery'|'camera') => {
    if (lock.current || disabled) return;
    lock.current = true; setBusy(true);
    try { Keyboard.dismiss();
      const photo = await pickPhoto(kind,square);
      if (active.current && photo === 'denied') Alert.alert(t('Fotoğraf çekmek için kamera izni gerekiyor.'));
      else if (active.current && typeof photo === 'object') setDraft(photo); }
    catch { if (active.current) Alert.alert(t('Fotoğraf hazırlanamadı.')); }
    finally { lock.current=false; if (active.current) setBusy(false); }
  };
  const chooseFromSheet = (kind:'gallery'|'camera') => {
    if (busy || disabled || chooserSelection.current) return;
    if (Platform.OS === 'ios') chooserSelection.current=kind;
    setChooser(false);
    if (Platform.OS !== 'ios') void choose(kind);
  };
  const sheetDismissed = () => {
    const kind=chooserSelection.current;
    chooserSelection.current=undefined;
    if (kind && active.current) void choose(kind);
  };
  const confirm = async (selected = draft, once = false, caption = '', seconds?: ViewOnceSeconds) => {
    if (!active.current || !selected || lock.current || disabled || (once && (!chatControls || !onSelectOnce || seconds === undefined))) {
      if (once) throw new Error('View-once send refused');
      return;
    }
    lock.current=true; setBusy(true);
    try { const sender = choosePhotoSender(once, (p:PrivatePhoto) => onSelect(p,caption),
      onSelectOnce && seconds !== undefined ? (p:PrivatePhoto) => onSelectOnce(p,seconds) : undefined);
      await sender(selected); if (active.current) { setDraft(undefined); setCameraOpen(false); } }
    catch (error) { if (once) throw error; if (active.current) Alert.alert(t('Fotoğraf kaydedilemedi.')); }
    finally { lock.current=false; if (active.current) setBusy(false); }
  };
  const fullEditor = photoEditorAvailable;
  const [openGallery, requestGallery] = useState(0);
  const launchGallery=useEffectEvent(()=>void choose('gallery'));
  useEffect(()=>{
    if(!openGallery)return;
    const request=setTimeout(()=>{if(active.current)launchGallery();},0);
    return ()=>clearTimeout(request);
  },[openGallery]);
  const open = () => {
    if (busy || disabled || (canOpen && !canOpen())) return;
    if (fullEditor && camera && Platform.OS === 'ios') { Keyboard.dismiss(); setCameraOpen(true); }
    else if (camera) setChooser(true);
    else requestGallery(n=>n+1);
  };
  const openRequested=useEffectEvent(open);
  const seenRequest=useRef<number|undefined>(undefined);
  useEffect(()=>{
    if (!requestOpen || disabled || busy || seenRequest.current===requestOpen) return;
    seenRequest.current=requestOpen;
    queueMicrotask(()=>{if(active.current)openRequested();});
  },[requestOpen,disabled,busy]);
  const preview = draft && !fullEditor ? uriFor(draft) : undefined;
  return <View style={stretchTrigger?{alignSelf:'stretch'}:{ alignItems:'flex-end', flexShrink:1 }}>
    {trigger ? trigger(open) : <Pressable testID="private-photo-pick" accessibilityRole="button" accessibilityLabel={t('Fotoğraf seç')}
      disabled={busy || disabled} accessibilityState={{disabled:busy || disabled}} onPress={open}
      style={{ minHeight:44, minWidth:44, justifyContent:'center', alignItems:'center' }}>{camera ? <Camera color={C.pink} size={22} /> : <ImageIcon color={C.pink} size={23} />}</Pressable>}
    <Modal visible={chooser} transparent animationType="fade" onDismiss={sheetDismissed} onRequestClose={() => setChooser(false)}>
      <View accessibilityViewIsModal style={{flex:1,justifyContent:'flex-end',padding:18,backgroundColor:'#0009'}}>
        <View style={{gap:5,padding:16,borderRadius:20,backgroundColor:C.white}}>
      <Pressable testID="private-photo-gallery" accessibilityRole="button" onPress={() => chooseFromSheet('gallery')}
        style={{minHeight:44,justifyContent:'center'}}><Text style={{color:C.pink}}>{t('Galeriden seç')}</Text></Pressable>
      <Pressable testID="private-photo-camera" accessibilityRole="button" onPress={() => chooseFromSheet('camera')}
        style={{minHeight:44,justifyContent:'center'}}><Text style={{color:C.pink}}>{t('Fotoğraf çek')}</Text></Pressable>
      <Button title={t('Vazgeç')} secondary onPress={() => setChooser(false)} />
        </View>
      </View>
    </Modal>
    {fullEditor ? <Modal visible={!!draft || cameraOpen} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => {
      if (!busy && !editorOperation.current) { if (draft) setDraft(undefined); else setCameraOpen(false); }
    }}>
      {/* A native full-screen modal owns a different iOS safe area from its presenter. */}
      <SafeAreaProvider>
      {draft ? <ChatPhotoEditor operationRef={editorOperation} mode={mode} photo={draft} disabled={!!disabled || busy}
        onConfirm={(p, caption)=>confirm(p,false,caption)} showViewOnce={chatControls && showViewOnce}
        onConfirmOnce={chatControls && onSelectOnce ? (p,seconds)=>confirm(p,true,'',seconds) : undefined} onCancel={() => { if (!editorOperation.current) setDraft(undefined); }} />
        : cameraOpen && <ChatCamera onClose={()=>setCameraOpen(false)} onCaptured={async source => {
          const photo = await photoFromSource(source,square);
          if (active.current) setDraft(photo);
        }} onGallery={async () => {
          const photo = await pickPhoto('gallery',square);
          if (typeof photo === 'object' && active.current) setDraft(photo);
        }} />}
      </SafeAreaProvider>
    </Modal> : <Modal visible={!!preview} animationType="fade" transparent onRequestClose={() => { if (!busy) setDraft(undefined); }}>
      <View accessibilityViewIsModal style={{ flex:1, justifyContent:'center', padding:22, backgroundColor:'#000B' }}>
        {preview && <Image source={{ uri:preview }} accessibilityLabel={t('Fotoğraf önizleme')} resizeMode="contain" style={{ height:'62%', width:'100%' }} />}
        <View style={{ alignSelf:'center', gap:8 }}>
          {chatControls && camera && showViewOnce && <ViewOnceUnavailable/>}
          <Button title={t(add ? 'Fotoğrafı ekle' : 'Fotoğrafı gönder')} busy={busy} disabled={disabled} onPress={() => void confirm()} />
          <Button title={t('Vazgeç')} secondary disabled={busy} onPress={() => setDraft(undefined)} />
        </View>
      </View>
    </Modal>}
  </View>;
}
export function PrivatePhotoView({ photo, draft, disabled, thumbnail = false, card = false, sticker = false, inChat = false }: { photo?:PrivatePhotoRecord; draft?:PrivatePhoto; disabled?:boolean; thumbnail?:boolean; card?:boolean; sticker?:boolean; inChat?:boolean }) {
  const C = useColors();

  const { t } = useTranslation();
  const [open,setOpen] = useState(false);
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') setOpen(false); });
    return () => sub.remove();
  },[]);
  const cachedBytes=photo?.photo_bytes, width=photo?.photo_width, height=photo?.photo_height;
  const exposeInline = thumbnail || sticker || inChat;
  const uri = useMemo(() => {
    if (!open && !exposeInline) return undefined;
    if (draft) return open ? uriFor(draft) : undefined;
    return cachedBytes && uriFor({ bytes:cachedBytes.toUint8Array(),width:width!,height:height! });
  }, [open,exposeInline,draft,cachedBytes,width,height]);
  const preview = open ? uri : undefined;
  const inlinePhoto = exposeInline ? uri : undefined;
  const chatSize = inChat && !sticker && width && height ? chatPhotoPreviewSize(width,height) : undefined;
  if (!draft && !cachedBytes) return null;
  return <>
    <Pressable testID="private-photo-open" accessibilityRole="button" accessibilityLabel={t('Fotoğrafı aç')} disabled={disabled} onPress={() => setOpen(true)}
      style={{ minHeight:44, flexDirection:'row', gap:8, alignItems:'center', paddingHorizontal:card ? 0 : inChat ? 8 : 12,
        ...(chatSize ? { paddingBottom:8 } : {}),
        ...(card ? {height:220,justifyContent:'center',backgroundColor:C.pale,borderRadius:5} : {}) }}>
      {inlinePhoto ? <Image testID={chatSize ? "chat-photo-thumbnail" : "memory-photo-thumbnail"} source={{uri:inlinePhoto}} accessibilityIgnoresInvertColors
        resizeMode={chatSize ? "contain" : "cover"} style={chatSize ? {...chatSize,borderRadius:12} : sticker ? { width:106,height:106,borderRadius:12 } : { width:'100%', height:220, borderRadius:5 }} />
        : <><ImageIcon color={C.pink} size={19} /><Text style={{ color:C.pink }}>{t('Fotoğrafı aç')}</Text></>}
    </Pressable>
    <Modal visible={open} animationType="fade" transparent onRequestClose={() => setOpen(false)}>
      <View accessibilityViewIsModal style={{ flex:1, justifyContent:'center', padding:22, backgroundColor:'#000C' }}>
        {preview ? <Image source={{ uri:preview }} accessibilityLabel={t('Fotoğraf')} resizeMode="contain" style={{ height:'72%', width:'100%' }} />
          : <Text style={{color:'white',textAlign:'center'}}>{t('Fotoğraf açılamadı.')}</Text>}
        <View style={{alignSelf:'center',marginTop:12}}><Button title={t('Kapat')} onPress={() => setOpen(false)} /></View>
      </View>
    </Modal>
  </>;
}
