import { useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from '../i18n/provider';
import { useColors } from './AppearanceProvider';
import { Button, Heading } from './ui';

type Action = { label:string; go:()=>void; destructive?:boolean };
export function ChatMessageActions({entries,close}:{entries:readonly Action[];close:()=>void}) {
  const {t}=useTranslation(), C=useColors();
  const [visible,setVisible]=useState(true), pending=useRef<(()=>void) | null>(null), dismissing=useRef(false);
  const finish=()=>{
    const go=pending.current;
    pending.current=null;
    close();
    if (go) requestAnimationFrame(go);
  };
  const dismiss=(go?:()=>void)=>{
    if (dismissing.current) return;
    dismissing.current=true;
    pending.current=go??null;
    setVisible(false);
    if (Platform.OS!=='ios') requestAnimationFrame(finish);
  };
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={()=>dismiss()}
    onDismiss={Platform.OS==='ios' ? finish : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="always" style={{backgroundColor:'#000A'}}
      contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center',padding:20}}>
      <View accessibilityViewIsModal style={{width:'100%',maxWidth:400,padding:16,borderRadius:18,backgroundColor:C.white,gap:6}}>
        <Heading size={19}>{t("Mesaj seçenekleri")}</Heading>
        {entries.map(entry=><Pressable key={entry.label} accessibilityRole="button"
          style={{minHeight:44,justifyContent:'center',paddingHorizontal:6}}
          onPress={()=>dismiss(entry.go)}>
          <Text style={{color:entry.destructive ? C.pink : C.ink,fontSize:16}}>{entry.label}</Text>
        </Pressable>)}
        <Button title={t("Vazgeç")} onPress={()=>dismiss()} secondary/>
      </View>
    </ScrollView>
  </Modal>;
}
