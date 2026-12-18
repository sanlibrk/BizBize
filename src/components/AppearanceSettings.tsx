import { Alert, Pressable, Text, View } from 'react-native';
import { Check, ChevronRight, Image as ImageIcon } from 'lucide-react-native';
import { useTranslation } from '../i18n/provider';
import { backgroundOptions, chatBackgroundLabels, chatBackgrounds, themeOptions } from '../lib/themePreferences';
import { useAppearance } from './AppearanceProvider';
import { useEffect, useRef, useState } from 'react';
import { pickPhoto } from './PrivatePhoto';
import { useApp } from '../store';
import { wallpaperScope } from '../lib/chatWallpaper';
import { setChatWallpaper, useChatWallpaper } from './useChatWallpaper';
import { ChatWallpaper } from './ChatWallpaper';

export function AppearanceSettings({wallpaperOnly=false,onWallpapers}:{wallpaperOnly?:boolean;onWallpapers?:()=>void}={}) {
  const {t,language}=useTranslation();
  const app=useApp();
  const scope=wallpaperScope(app.userId,app.coupleId,app.preview);
  return <AppearanceControls key={scope??'preview'} scope={scope} t={t} language={language} wallpaperOnly={wallpaperOnly} onWallpapers={onWallpapers}/>;
}
function AppearanceControls({scope,t,language,wallpaperOnly,onWallpapers}:{
  scope?:string; t:ReturnType<typeof useTranslation>['t']; language:string; wallpaperOnly:boolean; onWallpapers?:()=>void;
}) {
  const tr=(turkish:string,english:string,german:string)=>language==='de'?german:language==='en'?english:turkish;
  const uri=useChatWallpaper(scope);
  const active=useRef(true), pending=useRef(false);
  const [choosing,setChoosing]=useState(false);
  useEffect(()=>{active.current=true;return ()=>{active.current=false;};},[]);
  const choose=async()=>{
    if(!scope||pending.current)return;
    pending.current=true;setChoosing(true);
    try {
      const image=await pickPhoto('gallery');
      if(active.current&&typeof image==='object')setChatWallpaper(scope,image);
    } catch { if(active.current)Alert.alert(tr('Arka plan kaydedilemedi.','Could not save the background.','Hintergrund konnte nicht gespeichert werden.')); }
    finally {pending.current=false;if(active.current)setChoosing(false);}
  };
  const clear=()=>{
    if(!scope||!uri)return true;
    try { setChatWallpaper(scope); return true; }
    catch { Alert.alert(tr('Arka plan kaldırılamadı.','Could not remove the background.','Hintergrund konnte nicht entfernt werden.')); return false; }
  };
  const {colors:C,dark,preference,update}=useAppearance();
  const modes=['Sistem','Açık','Koyu'];
  const label=(id:typeof backgroundOptions[number])=> id==='default' ? tr('Düz','Plain','Einfarbig')
    : id==='rose' ? tr('Kalpli','Hearts','Herzen')
    : id==='peach' ? tr(chatBackgroundLabels[id],'Rex & Teddy · Peach','Rex & Teddy · Pfirsich')
    : id==='plum' ? tr(chatBackgroundLabels[id],'Rex & Teddy · Night','Rex & Teddy · Nacht') : t(chatBackgroundLabels[id]);
  const selectedPalette=chatBackgrounds[preference.background][dark?'dark':'light'];
  return <View testID="appearance-settings" style={{backgroundColor:C.white,borderColor:C.line,borderWidth:1,borderRadius:21,padding:18,gap:10}}>
    {!wallpaperOnly&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
      {themeOptions.map((mode,n)=><Pressable key={mode} testID={'theme-'+mode} accessibilityRole="button" accessibilityState={{selected:preference.mode===mode}}
        onPress={()=>update({mode})} style={{minHeight:44,justifyContent:'center',borderRadius:10,paddingHorizontal:13,backgroundColor:preference.mode===mode?C.pale:C.cream}}>
        <Text style={{color:C.ink,fontWeight:preference.mode===mode?'700':'400'}}>{t(modes[n])}</Text>
      </Pressable>)}
    </View>}
    {!wallpaperOnly&&onWallpapers&&<Pressable testID="settings-row-wallpaper" accessibilityRole="button" onPress={onWallpapers}
      style={{minHeight:53,flexDirection:'row',alignItems:'center',gap:10,borderTopColor:C.line,borderTopWidth:1,marginTop:4}}>
      <ImageIcon size={18} color={C.ink}/>
      <Text style={{flex:1,color:C.ink,fontSize:15,fontWeight:'600'}}>{t('Sohbet arka planı')}</Text>
      <ChevronRight size={16} color={C.muted}/>
    </Pressable>}
    {wallpaperOnly&&<>
    <View testID="wallpaper-selected-preview" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{height:118,overflow:'hidden',borderRadius:15,borderWidth:1,borderColor:C.line,backgroundColor:selectedPalette[0],padding:18,gap:10,justifyContent:'center'}}>
      <ChatWallpaper id={preference.background} accent={selectedPalette[1]} dark={dark} uri={uri} previewSize={49}/>
      <View style={{alignSelf:'flex-start',width:'38%',padding:8,borderRadius:10,borderBottomLeftRadius:3,backgroundColor:C.white}}>
        <View style={{height:3,width:'86%',borderRadius:2,backgroundColor:C.muted,opacity:.44}}/>
      </View>
      <View style={{alignSelf:'flex-end',width:'31%',padding:8,borderRadius:10,borderBottomRightRadius:3,backgroundColor:C.pale}}>
        <View style={{height:3,width:'78%',borderRadius:2,backgroundColor:C.pink,opacity:.50}}/>
      </View>
    </View>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
      {backgroundOptions.map(background=>{
        const selected=!uri&&preference.background===background;
        const palette=chatBackgrounds[background][dark?'dark':'light'];
        return <Pressable key={background} testID={'background-'+background} accessibilityRole="button"
          accessibilityState={{selected,disabled:choosing}} disabled={choosing}
          onPress={()=>{if(clear())update({background});}}
          style={{flexBasis:'46%',flexGrow:1,minWidth:88,maxWidth:'50%',borderRadius:12,borderWidth:1,borderColor:selected?C.pink:C.line,
            backgroundColor:selected?C.pale:C.white,padding:5,gap:5}}>
          <View accessible={false} style={{height:66,overflow:'hidden',borderRadius:8,backgroundColor:palette[0]}}>
            <ChatWallpaper id={background} accent={palette[1]} dark={dark} previewSize={31}/>
          </View>
          <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:3,paddingBottom:3,gap:4}}>
            <Text style={{color:C.ink,flex:1,fontSize:12,fontWeight:selected?'700':'500'}}>{label(background)}</Text>
            {selected&&<Check accessible={false} size={13} color={C.pink}/>}
          </View>
        </Pressable>;
      })}
    </View>
    {scope && <View style={{gap:6,alignItems:'flex-start'}}>
      <Pressable testID="wallpaper-photo-pick" accessibilityRole="button" accessibilityState={{selected:!!uri,disabled:choosing}} onPress={()=>void choose()} disabled={choosing}
        style={{minHeight:44,backgroundColor:uri?C.pale:C.cream,justifyContent:'center',borderRadius:9,paddingHorizontal:10}}>
        <Text style={{color:C.ink,fontWeight:'600'}}>{tr(uri?'Fotoğrafı değiştir':'Galeriden arka plan seç',uri?'Change photo':'Choose background from photos',uri?'Foto ändern':'Hintergrund aus Fotos wählen')}</Text>
      </Pressable>
      <Text style={{color:C.muted}}>{tr('Fotoğraf yalnızca bu cihazda kalır.','Your photo stays on this device.','Dein Foto bleibt auf diesem Gerät.')}</Text>
      {!!uri&&<Pressable testID="wallpaper-photo-remove" accessibilityRole="button" disabled={choosing} onPress={()=>{clear();}}
        style={{minHeight:44,justifyContent:'center'}}><Text style={{color:C.pink}}>{tr('Fotoğrafı kaldır','Remove photo','Foto entfernen')}</Text></Pressable>}
    </View>}
    </>}
  </View>;
}
