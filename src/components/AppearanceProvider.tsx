import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { chatBackgrounds, darkColors, decodeTheme, initialTheme, lightColors, type ThemePreference } from '../lib/themePreferences';
const key='bizbize.appearance.v1';
function appearance(preference:ThemePreference,dark:boolean) {
  return {preference,dark,colors:dark?darkColors:lightColors,background:chatBackgrounds[preference.background][dark?'dark':'light']};
}
const AppearanceContext=createContext({...appearance(initialTheme,false),update:(_patch:Partial<ThemePreference>)=>{}});
export const useAppearance=()=>useContext(AppearanceContext);
export const useColors=()=>useAppearance().colors;
export function AppearanceProvider({children}:{children:ReactNode}) {
  const system=useColorScheme();
  const [pref,setPref]=useState(initialTheme);
  const latest=useRef(initialTheme);
  const edited=useRef(false);
  const queue=useRef(Promise.resolve());
  useEffect(()=>{
    let active=true;
    void AsyncStorage.getItem(key).then(raw=>{
      if(active&&!edited.current) {latest.current=decodeTheme(raw);setPref(latest.current);}
    }).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  const update=useCallback((patch:Partial<ThemePreference>)=>{
    edited.current=true;
    latest.current={...latest.current,...patch};
    setPref(latest.current);
    const stored=JSON.stringify(latest.current);
    queue.current=queue.current.then(()=>AsyncStorage.setItem(key,stored)).catch(()=>{});
  },[]);
  const value=useMemo(()=>({...appearance(pref,pref.mode==='dark'||pref.mode==='system'&&system==='dark'),update}),[pref,system,update]);
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}
