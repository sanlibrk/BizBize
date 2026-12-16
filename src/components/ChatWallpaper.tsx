import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { wallpaperPattern, type ChatBackground } from '../lib/themePreferences';

const rex=require('../../assets/pair-avatars/rex.png');
const teddy=require('../../assets/pair-avatars/teddy.png');
const heart='M12 21C-6 10 3 1 12 8C21 1 30 10 12 21Z';

export const ChatWallpaper=memo(function ChatWallpaper({id,accent,dark,uri}:{
  id:ChatBackground; accent:string; dark:boolean; uri?:string;
}) {
  const pattern=wallpaperPattern(id);
  if (uri) return <View testID="chat-wallpaper-photo" pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
    <Image source={{uri}} accessible={false} resizeMode="cover" style={StyleSheet.absoluteFill}/>
    <View style={[StyleSheet.absoluteFill,{backgroundColor:dark?'#1511169E':'#FFF7F273'}]}/>
  </View>;
  if(pattern==='plain') return null;
  const tile=pattern==='hearts'?96:32;
  return <View testID={'chat-wallpaper-'+pattern} pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
    <Svg accessible={false} width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs><Pattern id="bizChatBackground" width={tile} height={tile} patternUnits="userSpaceOnUse">
        {pattern==='hearts' ? <>
          <Path d={heart} transform="translate(12 8) rotate(-12 12 12)" fill={accent} opacity={.58}/>
          <Path d={heart} transform="translate(65 55) scale(.58) rotate(15 12 12)" fill={accent} opacity={.45}/>
          <Circle cx={53} cy={25} r={1.65} fill={accent}/>
        </> : <Circle cx={5} cy={5} r={1.05} fill={accent} opacity={.5}/>}
      </Pattern></Defs>
      <Rect width="100%" height="100%" fill="url(#bizChatBackground)"/>
    </Svg>
    {pattern==='mascots' && <View style={{position:'absolute',left:0,right:0,top:'17%',height:'53%',justifyContent:'space-between',opacity:dark?.22:.30}}>
      <Image source={id==='plum'?teddy:rex} accessible={false} resizeMode="contain" style={{width:126,height:126,alignSelf:'flex-end',marginRight:22,transform:[{rotate:'10deg'}]}}/>
      <Image source={id==='plum'?rex:teddy} accessible={false} resizeMode="contain" style={{width:134,height:134,alignSelf:'flex-start',marginLeft:17,transform:[{rotate:'-12deg'}]}}/>
    </View>}
  </View>;
});
