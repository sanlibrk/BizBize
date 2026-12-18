import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { wallpaperAlpha, wallpaperArt, wallpaperPattern, type ChatBackground } from '../lib/themePreferences';

const rex=require('../../assets/pair-avatars/rex.png');
const teddy=require('../../assets/pair-avatars/teddy.png');

export const ChatWallpaper=memo(function ChatWallpaper({id,accent,dark,uri,previewSize}:{
  id:ChatBackground; accent:string; dark:boolean; uri?:string; previewSize?:number;
}) {
  if (uri) return <View testID="chat-wallpaper-photo" pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
    <Image source={{uri}} accessible={false} resizeMode="cover" style={StyleSheet.absoluteFill}/>
    <View style={[StyleSheet.absoluteFill,{backgroundColor:dark?'#1511169E':'#FFF7F273'}]}/>
  </View>;
  if (id==='default') return null;
  const pattern=wallpaperPattern(id);
  const art=wallpaperArt[id];
  const alpha=dark?wallpaperAlpha.dark:wallpaperAlpha.light;
  return <View testID={'chat-wallpaper-'+pattern} pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
    <Svg accessible={false} width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
      <Path d={art.field} fill={accent} opacity={alpha.field}/>
      <Path d={art.contour} fill="none" stroke={accent} strokeWidth={1.4} strokeLinecap="round" opacity={alpha.contour}/>
    </Svg>
    {pattern==='mascots' && <View style={styles.mascots}>
      <Image source={id==='plum'?teddy:rex} accessible={false} resizeMode="contain" style={[styles.character,styles.upper,previewSize ? {width:previewSize,height:previewSize} : undefined,{opacity:dark?.13:.17}]}/>
      <Image source={id==='plum'?rex:teddy} accessible={false} resizeMode="contain" style={[styles.character,styles.lower,previewSize ? {width:previewSize,height:previewSize} : undefined,{opacity:dark?.13:.17}]}/>
    </View>}
  </View>;
});

const styles=StyleSheet.create({
  mascots:{position:'absolute',top:0,right:0,bottom:0,left:0},
  character:{width:118,height:118,position:'absolute'},
  upper:{top:'5%',right:'7%',transform:[{rotate:'8deg'}]},
  lower:{bottom:'5%',left:'7%',transform:[{rotate:'-8deg'}]},
});
