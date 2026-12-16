import { useEffect, useRef, useState } from 'react';
import { Linking, Switch, View } from 'react-native';
import { changeDevicePushContentPreview } from '../lib/chatPushDevice';
import { devicePushContentPreview } from '../lib/chatPushPreviewPreference';
import { Body, Button, Heading } from './ui';
import { useTranslation } from '../i18n/provider';

export function PushContentPreviewSettings({uid,pairId}:{uid:string;pairId:string}) {
  const {t}=useTranslation();
  const [enabled,setEnabled]=useState<boolean>();
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState<'saved'|'off'|'error'>();
  const active=useRef(false), lock=useRef(false);
  useEffect(()=>{
    active.current=true;
    void devicePushContentPreview(uid).then(value=>{if(active.current)setEnabled(value);})
      .catch(()=>{if(active.current){setEnabled(false);setStatus('error');}});
    return ()=>{active.current=false;};
  },[uid]);
  const change=async(value:boolean)=>{
    if(lock.current)return;
    lock.current=true;setBusy(true);setStatus(undefined);
    try{
      const result=await changeDevicePushContentPreview(uid,pairId,value);
      if(active.current){setEnabled(value);setStatus(result);}
    }catch{if(active.current)setStatus('error');}
    finally{lock.current=false;if(active.current)setBusy(false);}
  };
  const title=t('Bildirimde mesaj önizlemesi');
  return <View style={{gap:8,paddingVertical:4}}>
    <View style={{ flexDirection:'row',alignItems:'center',gap:10 }}>
      <View style={{flex:1}}><Heading size={18}>{title}</Heading></View>
      <Switch testID="push-content-preview" accessibilityLabel={title}
        disabled={busy||enabled===undefined} value={enabled===true} onValueChange={value=>void change(value)} />
    </View>
    <Body muted>{t('Bu cihazda açarsan kısa mesaj metni Expo ve Apple üzerinden gönderilir. Kilit ekranında görünmesini iPhone’un Önizlemeleri Göster ayarı belirler.')}</Body>
    {status && <View accessibilityLiveRegion="polite"><Body muted>
      {status==='saved' ? t('Önizleme ayarı bu cihaz için kaydedildi.')
        : status==='off' ? t('Seçim kaydedildi. Bu cihazda bildirimler açılınca geçerli olur.')
        : t('Değişiklik doğrulanmadı. Eski bildirim ayarı hâlâ geçerli olabilir; tekrar dene.')}
    </Body></View>}
    <Button title={t('Önizleme ayarları için iPhone Ayarları’nı aç')} secondary disabled={busy}
      onPress={()=>void Linking.openSettings().catch(()=>setStatus('error'))} />
  </View>;
}
