import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, View } from 'react-native';
import { errorSource } from '../i18n/translate';
import { useTranslation } from '../i18n/provider';
import { Body, Button, Field, Heading } from './ui';
import { useColors } from './AppearanceProvider';

export function ChatMessageEditor({body, cancel, save}:{
  body:string; cancel:()=>void; save:(next:string)=>Promise<void>;
}) {
  const {t}=useTranslation(), colors=useColors();
  const [draft,setDraft]=useState(body),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const lock=useRef(false),active=useRef(true);
  useEffect(()=>{active.current=true;return ()=>{active.current=false;};},[]);
  const confirm=async()=>{
    const clean=draft.trim();
    if (lock.current || !clean || clean===body) return;
    lock.current=true;setBusy(true);setError('');
    try { await save(clean); if (active.current) cancel(); }
    catch (cause) { if (active.current) setError(errorSource(cause,'Mesaj güncellenemedi.')); }
    finally { lock.current=false; if (active.current) setBusy(false); }
  };
  return <Modal transparent animationType="fade" onRequestClose={()=>{if(!lock.current) cancel();}}>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:'#000A'}}>
      <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="always"
        contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center',padding:20}}>
        <View accessibilityViewIsModal style={{width:'100%',maxWidth:520,padding:16,gap:12,borderRadius:18,backgroundColor:colors.white}}>
          <Heading size={20}>{t("Mesajı düzenle")}</Heading>
          <Field label={t("Mesaj")} testID="chat-message-edit-input" value={draft} onChangeText={setDraft} multiline autoFocus maxLength={2000} editable={!busy}/>
          {!!error && <Body style={{color:colors.pink}}>{t(error)}</Body>}
          <Button title={t("Kaydet")} onPress={()=>void confirm()} disabled={!draft.trim()||draft.trim()===body} busy={busy}/>
          <Button title={t("Vazgeç")} onPress={cancel} disabled={busy} secondary/>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </Modal>;
}
