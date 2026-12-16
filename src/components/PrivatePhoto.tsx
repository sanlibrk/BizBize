import { useColors } from './AppearanceProvider';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Image, Keyboard, Modal, Pressable, Text, View } from 'react-native';
import { ImageIcon } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File, Paths } from 'expo-file-system';
import { encode, decode } from 'base64-arraybuffer';
import { useTranslation } from '../i18n/provider';
import { cleanPrivateJpeg, MAX_PRIVATE_PHOTO_EDGE, type PrivatePhoto, type PrivatePhotoRecord, validPrivatePhoto } from '../lib/privatePhoto';
import { PERSONAL_STICKER_EDGE } from '../lib/personalSticker';
import { Button } from './ui';
import { ChatPhotoEditor } from './ChatPhotoEditor';
import { photoEditorAvailable } from '../lib/photoEditor';

export async function pickPhoto(kind:'gallery'|'camera', forSticker = false) {
  if (kind === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return 'denied';
  const select = kind === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await select({ mediaTypes:['images'], allowsEditing:forSticker, aspect:forSticker ? [1,1] : undefined, exif:false });
  if (result.canceled) return undefined;
  const source = result.assets[0];
  if (!source?.uri || !source.width || !source.height) throw new Error('Invalid image');
  try {
  for (const [edge, quality] of (forSticker ? [[PERSONAL_STICKER_EDGE,.78],[320,.70],[240,.62]] : [[MAX_PRIVATE_PHOTO_EDGE,.74],[900,.62],[720,.55],[560,.45]])) {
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
      if (clean) return clean;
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

export function PrivatePhotoPicker({ add, camera, onSelect, onSelectOnce, disabled }: {
  add?: boolean; camera?:boolean; disabled?: boolean; onSelect: (photo: PrivatePhoto) => Promise<void>; onSelectOnce?: (photo: PrivatePhoto) => Promise<void>;
}) {
  const C = useColors();

  const { t } = useTranslation();
  const [chooser,setChooser] = useState(false);
  const [draft,setDraft] = useState<PrivatePhoto>();
  const [busy,setBusy] = useState(false);
  const active = useRef(true), lock = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const choose = async (kind:'gallery'|'camera') => {
    if (lock.current || disabled) return;
    lock.current = true; setBusy(true);
    try { Keyboard.dismiss();
      const photo = await pickPhoto(kind);
      if (active.current && photo === 'denied') Alert.alert(t('Fotoğraf çekmek için kamera izni gerekiyor.'));
      else if (active.current && typeof photo === 'object') setDraft(photo); }
    catch { if (active.current) Alert.alert(t('Fotoğraf hazırlanamadı.')); }
    finally { lock.current=false; if (active.current) setBusy(false); }
  };
  const confirm = async (selected = draft, once = false) => {
    if (!selected || lock.current || disabled || (once && !onSelectOnce)) return;
    lock.current=true; setBusy(true);
    try { await (once ? onSelectOnce! : onSelect)(selected); if (active.current) setDraft(undefined); }
    catch { if (active.current) Alert.alert(t('Fotoğraf kaydedilemedi.')); }
    finally { lock.current=false; if (active.current) setBusy(false); }
  };
  const preview = draft ? uriFor(draft) : undefined;
  return <View style={{ alignItems:'flex-end', flexShrink:1 }}>
    <Pressable testID="private-photo-pick" accessibilityRole="button" accessibilityLabel={t('Fotoğraf seç')}
      disabled={busy || disabled} accessibilityState={{disabled:busy || disabled}} onPress={() => { if (camera) setChooser(true); else void choose('gallery'); }}
      style={{ minHeight:44, minWidth:44, justifyContent:'center', alignItems:'center' }}><ImageIcon color={C.pink} size={23} /></Pressable>
    {chooser && <View style={{ gap:5 }}>
      <Pressable testID="private-photo-gallery" accessibilityRole="button" onPress={() => { setChooser(false); void choose('gallery'); }}
        style={{minHeight:44,justifyContent:'center'}}><Text style={{color:C.pink}}>{t('Galeriden seç')}</Text></Pressable>
      <Pressable testID="private-photo-camera" accessibilityRole="button" onPress={() => { setChooser(false); void choose('camera'); }}
        style={{minHeight:44,justifyContent:'center'}}><Text style={{color:C.pink}}>{t('Fotoğraf çek')}</Text></Pressable>
      <Button title={t('Vazgeç')} secondary onPress={() => setChooser(false)} />
    </View>}
    <Modal visible={!!preview} animationType="fade" transparent onRequestClose={() => { if (!busy) setDraft(undefined); }}>
      <View accessibilityViewIsModal style={{ flex:1, justifyContent:'center', padding:22, backgroundColor:'#000B' }}>
        {!add && camera && photoEditorAvailable && draft ? <ChatPhotoEditor photo={draft} disabled={!!disabled || busy} onConfirm={confirm} onConfirmOnce={onSelectOnce ? p=>confirm(p,true) : undefined} onCancel={() => setDraft(undefined)} /> : <>
        {preview && <Image source={{ uri:preview }} accessibilityLabel={t('Fotoğraf önizleme')} resizeMode="contain" style={{ height:'62%', width:'100%' }} />}
        <View style={{ alignSelf:'center', gap:8 }}>
          <Button title={t(add ? 'Fotoğrafı ekle' : 'Fotoğrafı gönder')} busy={busy} disabled={disabled} onPress={() => void confirm()} />
          <Button title={t('Vazgeç')} secondary disabled={busy} onPress={() => setDraft(undefined)} />
        </View></>}
      </View>
    </Modal>
  </View>;
}
export function PrivatePhotoView({ photo, draft, disabled, thumbnail = false, card = false, sticker = false }: { photo?:PrivatePhotoRecord; draft?:PrivatePhoto; disabled?:boolean; thumbnail?:boolean; card?:boolean; sticker?:boolean }) {
  const C = useColors();

  const { t } = useTranslation();
  const [open,setOpen] = useState(false);
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') setOpen(false); });
    return () => sub.remove();
  },[]);
  const cachedBytes=photo?.photo_bytes, width=photo?.photo_width, height=photo?.photo_height;
  const preview = useMemo(() => {
    if (!open) return undefined;
    if (draft) return uriFor(draft);
    return cachedBytes && uriFor({ bytes:cachedBytes.toUint8Array(),width:width!,height:height! });
  }, [open,draft,cachedBytes,width,height]);
  const inlinePhoto = useMemo(() => (thumbnail || sticker) && cachedBytes ? uriFor({bytes:cachedBytes.toUint8Array(),
    width:width!,height:height!}) : undefined, [thumbnail,sticker,cachedBytes,width,height]);
  if (!draft && !cachedBytes) return null;
  return <>
    <Pressable testID="private-photo-open" accessibilityRole="button" disabled={disabled} onPress={() => setOpen(true)}
      style={{ minHeight:44, flexDirection:'row', gap:8, alignItems:'center', paddingHorizontal:card ? 0 : 12,
        ...(card ? {height:220,justifyContent:'center',backgroundColor:C.pale,borderRadius:5} : {}) }}>
      {inlinePhoto ? <Image testID="memory-photo-thumbnail" source={{uri:inlinePhoto}} accessibilityIgnoresInvertColors
        resizeMode="cover" style={sticker ? { width:106,height:106,borderRadius:12 } : { width:'100%', height:220, borderRadius:5 }} />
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
