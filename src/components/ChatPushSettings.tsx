import { pushLanguage } from '../i18n/languages';
import { useColors } from './AppearanceProvider';
import * as Notifications from 'expo-notifications';
import React, { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { useTranslation } from '../i18n/provider';
import { disableChatPush, enableChatPush, refreshChatPush, supportsChatPush } from '../lib/chatPushDevice';
import { Body, Button, Heading } from './ui';
import { NotificationToneSettings } from './NotificationToneSettings';
import { PushContentPreviewSettings } from './PushContentPreviewSettings';
import { pushContentPreviewAvailable } from '../lib/chatPushPreviewPreference';
import { hasPushToneSettings } from '../lib/notificationTones';

const labels = {
  tr: { title:'Mesaj bildirimleri', detail:'Yeni mesajları bildir. Varsayılan olarak kilit ekranına mesaj metni gönderilmez.',
    on:'Bu telefonda aç', off:'Bu telefonda kapat', active:'Bu telefonda açık', system:'Bildirimlere iPhone ayarlarından izin ver.',
    elsewhere:'Bildirimler bu telefonda açık değil. Açarsan diğer telefonun yerini alır.',
    center:'Bildirim Merkezi iPhone ayarlarında kapalı. Mesajları uygulamayı açmadan görmek için Bildirim Merkezi’ni aç.',
    pending:'Bağlantıyı kontrol edip tekrar dene. Ayarın güncellendiği doğrulanamadı.', settings:'iPhone ayarlarını aç' },
  en: { title:'Message notifications', detail:'Get a private alert for new messages. Message text is not sent to the lock screen by default.',
    on:'Enable on this iPhone', off:'Disable on this iPhone', active:'Enabled on this iPhone', system:'Allow notifications in iPhone Settings.',
    elsewhere:'Notifications are not enabled on this iPhone. Enabling replaces any previous device.',
    center:'Notification Center is off in iPhone Settings. Turn it on to read notifications without opening the app.',
    pending:'Check your connection and try again. This change wasn’t confirmed.', settings:'Open iPhone Settings' },
  de: { title:'Nachrichtenmitteilungen', detail:'Standardmäßig wird kein Nachrichtentext an den Sperrbildschirm gesendet.',
    on:'Auf diesem iPhone aktivieren', off:'Auf diesem iPhone deaktivieren', active:'Auf diesem iPhone aktiviert', system:'Erlaube Mitteilungen in den iPhone-Einstellungen.',
    elsewhere:'Auf diesem iPhone nicht aktiv. Die Aktivierung ersetzt das bisherige Gerät.',
    center:'Die Mitteilungszentrale ist in den iPhone-Einstellungen deaktiviert. Aktiviere sie, um Mitteilungen ohne Öffnen der App zu lesen.',
    pending:'Prüfe die Verbindung und versuche es erneut. Die Änderung wurde nicht bestätigt.', settings:'iPhone-Einstellungen öffnen' },
} as const;

export function ChatPushSettings({ uid, pairId }: { uid: string; pairId: string }) {
  const C = useColors();

  const { language } = useTranslation();
  const m = labels[pushLanguage(language)];
  const [state, setState] = useState<'enabled' | 'off' | 'system-off' | 'elsewhere' | 'unknown'>('unknown');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [centerOff,setCenterOff]=useState(false);

  useEffect(() => {
    if (!supportsChatPush) return;
    let live = true;
    const renew = () => {
      void Notifications.getPermissionsAsync().then(permission=>{
        if(live)setCenterOff(permission.granted && permission.ios?.allowsDisplayInNotificationCenter===false);
      }).catch(()=>{});
      void refreshChatPush(uid, pairId, language).then(next => {
      if (live) { setState(next); setError(false); }
    }).catch(() => { if (live) setError(true); }); };
    renew();
    const state = AppState.addEventListener('change', next => { if (next === 'active') renew(); });
    return () => { live = false; state.remove(); };
  }, [uid, pairId, language]);

  const run = async (action: 'enable' | 'disable') => {
    setBusy(true); setError(false);
    try {
      if (action === 'disable') { await disableChatPush(uid); setState('off'); }
      else setState(await enableChatPush(uid, pairId, language));
    } catch { setError(true); }
    finally { setBusy(false); }
  };
  if (!supportsChatPush) return null;
  return <View style={{ backgroundColor:C.white, borderWidth:1, borderColor:C.line, borderRadius:21, padding:19, gap:13 }}>
    <Heading size={23}>{m.title}</Heading><Body muted>{m.detail}</Body>
    {state === 'enabled' && <Body>{m.active}</Body>}
    {state === 'enabled' && centerOff && <><Body muted>{m.center}</Body><Button title={m.settings} secondary onPress={() => void Linking.openSettings().catch(() => setError(true))} /></>}
    {state === 'elsewhere' && <Body muted>{m.elsewhere}</Body>}
    {state === 'system-off' && <><Body muted>{m.system}</Body><Button title={m.settings} secondary onPress={() => void Linking.openSettings().catch(() => setError(true))} /></>}
    {state !== 'unknown' && state !== 'enabled' && state !== 'system-off' && <Button title={m.on} busy={busy} onPress={() => void run('enable')} />}
    {(state === 'enabled' || error) && <Button title={m.off} secondary busy={busy} onPress={() => void run('disable')} />}
    {error && <Body style={{color:C.pink}}>{m.pending}</Body>}
    {pushContentPreviewAvailable && <PushContentPreviewSettings uid={uid} pairId={pairId} />}
    {hasPushToneSettings && <NotificationToneSettings uid={uid} pairId={pairId} />}
  </View>;
}
