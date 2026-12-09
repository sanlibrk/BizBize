import React, { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { useTranslation } from '../i18n/provider';
import { disableChatPush, enableChatPush, refreshChatPush, supportsChatPush } from '../lib/chatPushDevice';
import { Body, Button, C, Heading } from './ui';

const labels = {
  tr: { title:'Mesaj bildirimleri', detail:'Yeni mesajları bildir. Kilit ekranında mesajın içeriği görünmez.',
    on:'Bu telefonda aç', off:'Bu telefonda kapat', active:'Bu telefonda açık', system:'Bildirimlere iPhone ayarlarından izin ver.',
    elsewhere:'Bildirimler bu telefonda açık değil. Açarsan diğer telefonun yerini alır.',
    pending:'Bağlantıyı kontrol edip tekrar dene. Ayarın güncellendiği doğrulanamadı.', settings:'iPhone ayarlarını aç' },
  en: { title:'Message notifications', detail:'Get a private alert for new messages. Message text is not shown on the lock screen.',
    on:'Enable on this iPhone', off:'Disable on this iPhone', active:'Enabled on this iPhone', system:'Allow notifications in iPhone Settings.',
    elsewhere:'Notifications are not enabled on this iPhone. Enabling replaces any previous device.',
    pending:'Check your connection and try again. This change wasn’t confirmed.', settings:'Open iPhone Settings' },
  de: { title:'Nachrichtenmitteilungen', detail:'Bei neuen Nachrichten erscheint ein Hinweis ohne Nachrichtentext auf dem Sperrbildschirm.',
    on:'Auf diesem iPhone aktivieren', off:'Auf diesem iPhone deaktivieren', active:'Auf diesem iPhone aktiviert', system:'Erlaube Mitteilungen in den iPhone-Einstellungen.',
    elsewhere:'Auf diesem iPhone nicht aktiv. Die Aktivierung ersetzt das bisherige Gerät.',
    pending:'Prüfe die Verbindung und versuche es erneut. Die Änderung wurde nicht bestätigt.', settings:'iPhone-Einstellungen öffnen' },
} as const;

export function ChatPushSettings({ uid, pairId }: { uid: string; pairId: string }) {
  const { language } = useTranslation();
  const m = labels[language];
  const [state, setState] = useState<'enabled' | 'off' | 'system-off' | 'elsewhere' | 'unknown'>('unknown');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!supportsChatPush) return;
    let live = true;
    const renew = () => { void refreshChatPush(uid, pairId, language).then(next => {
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
    {state === 'elsewhere' && <Body muted>{m.elsewhere}</Body>}
    {state === 'system-off' && <><Body muted>{m.system}</Body><Button title={m.settings} secondary onPress={() => void Linking.openSettings().catch(() => setError(true))} /></>}
    {state !== 'unknown' && state !== 'enabled' && state !== 'system-off' && <Button title={m.on} busy={busy} onPress={() => void run('enable')} />}
    {(state === 'enabled' || error) && <Button title={m.off} secondary busy={busy} onPress={() => void run('disable')} />}
    {error && <Body style={{color:C.pink}}>{m.pending}</Body>}
  </View>;
}
