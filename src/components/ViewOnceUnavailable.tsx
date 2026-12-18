import { Text, View } from 'react-native';
import { useTranslation } from '../i18n/provider';

export function ViewOnceUnavailable() {
  const { language,t }=useTranslation();
  const text=language==='tr'?'Tek seferlik gönderim henüz kullanıma açık değil. Normal gönderim kalıcıdır.'
    :language==='de'?'Einmalfotos sind noch nicht verfügbar. Normal gesendete Fotos bleiben im Chat.'
    :'View-once sending is not available yet. Normally sent photos remain in the chat.';
  return <View testID="view-once-unavailable" style={{gap:4,paddingVertical:6}}>
    <Text style={{color:'#fff',fontWeight:'600'}}>{t('Bir kez görüntüle')}</Text>
    <Text style={{color:'#e7dbe4',fontSize:13}}>{text}</Text>
  </View>;
}
