import { Alert, Image, Pressable, Text, View } from 'react-native';
import { useTranslation } from '../i18n/provider';
import { backgroundOptions, chatBackgroundLabels, chatBackgrounds, themeOptions, wallpaperPattern } from '../lib/themePreferences';
import { useAppearance } from './AppearanceProvider';
import { Heading } from './ui';
import { useEffect, useRef, useState } from 'react';
import { pickPhoto } from './PrivatePhoto';
import { useApp } from '../store';
import { wallpaperScope } from '../lib/chatWallpaper';
import { setChatWallpaper, useChatWallpaper } from './useChatWallpaper';
import { ChatWallpaper } from './ChatWallpaper';

export function AppearanceSettings() {
  const {t,language}=useTranslation();
  const app=useApp();
  const scope=wallpaperScope(app.userId,app.coupleId,app.preview);
  return <AppearanceControls key={scope??'preview'} scope={scope} t={t} language={language}/>;
}
function AppearanceControls({scope,t,language}:{scope?:string; t:ReturnType<typeof useTranslation>['t']; language:string}) {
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
  return <View testID="appearance-settings" style={{backgroundColor:C.white,borderColor:C.line,borderWidth:1,borderRadius:21,padding:18,gap:10}}>
    <Heading size={23}>{t('Görünüm')}</Heading>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
      {themeOptions.map((mode,n)=><Pressable key={mode} testID={'theme-'+mode} accessibilityRole="button" accessibilityState={{selected:preference.mode===mode}}
        onPress={()=>update({mode})} style={{minHeight:44,justifyContent:'center',borderRadius:10,paddingHorizontal:13,backgroundColor:preference.mode===mode?C.pale:C.cream}}>
        <Text style={{color:C.ink,fontWeight:preference.mode===mode?'700':'400'}}>{t(modes[n])}</Text>
      </Pressable>)}
    </View>
    <Text style={{color:C.muted}}>{t('Sohbet arka planı')}</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
      {backgroundOptions.map(background=>{
        const selected=!uri&&preference.background===background;
        const palette=chatBackgrounds[background][dark?'dark':'light'];
        return <Pressable key={background} testID={'background-'+background} accessibilityRole="button" accessibilityState={{selected,disabled:choosing}} disabled={choosing}
          onPress={()=>{if(clear())update({background});}} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:6,borderRadius:9,paddingHorizontal:7,borderWidth:1,borderColor:selected?C.pink:C.line,backgroundColor:selected?C.pale:C.white}}>
          <View style={{width:25,height:25,overflow:'hidden',borderRadius:7,backgroundColor:palette[0],borderColor:palette[1],borderWidth:1}}>
            {wallpaperPattern(background)==='mascots' ? <Image source={background==='peach'?require('../../assets/pair-avatars/rex.png'):require('../../assets/pair-avatars/teddy.png')} accessible={false} style={{width:23,height:23}}/>
              : wallpaperPattern(background)==='hearts'?<Text style={{color:C.pink,textAlign:'center',fontSize:16}}>♥</Text>:<ChatWallpaper id={background} accent={palette[1]} dark={dark}/>}
          </View>
          <Text style={{color:C.ink}}>{label(background)}</Text>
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
  </View>;
}
