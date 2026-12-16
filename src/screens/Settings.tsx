import { PairAvatar } from '../components/PairAvatar';
import { pairAvatar } from '../lib/pairAvatars';
import { errorSource } from '../i18n/translate';
import { LanguageSelector } from '../components/LanguageSelector';
import { ChatPushSettings } from '../components/ChatPushSettings';
import { PairStatusSettings } from '../components/PairStatus';
import { useTranslation } from '../i18n/provider';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { AppState, Pressable, ScrollView, View, Text } from 'react-native';
import { MapPin, ShieldCheck, LogOut, Radio, Trash2, Unlink, Check, MapPinOff } from 'lucide-react-native';
import { useApp } from '../store';
import { inspectSharingMode, startSharing, stopSharing } from '../lib/location';
import { selectedLocationOption, type DeviceSharingMode, type LocationOption } from '../lib/locationSelection';
import { Body, Button, C, CloseRow, Heading } from '../components/ui';
import { locationState, relativeTime } from '../domain';

export default function Settings({ close }: { close: () => void }) {
  const { t, language } = useTranslation();
  const app = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState<'disconnect' | 'delete' | null>(null);
  const own = app.data.locations.find(l => l.user_id === app.userId);
  const { userId, coupleId, preview } = app;
  const cloudVersion = own?.version;
  const cloudSharing = !!own?.sharing;
  const scope = JSON.stringify([userId, coupleId, cloudSharing, cloudVersion]);
  const [modeState, setModeState] = useState<{ scope: string; mode: DeviceSharingMode }>();
  useEffect(() => {
    if (preview || busy || !coupleId) return;
    let current = true;
    let checkId = 0;
    const check = () => {
      const id = ++checkId;
      setModeState(undefined);
      void inspectSharingMode({ userId, coupleId }, cloudVersion).then(mode => {
        if (current && id === checkId) setModeState({ scope, mode });
      }).catch(() => { /* Unknown is not shown as an active mode. */ });
    };
    check();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') check(); });
    return () => { current = false; subscription.remove(); };
  }, [userId, coupleId, preview, busy, cloudVersion, scope]);
  const deviceMode = !coupleId ? 'idle' : modeState?.scope === scope ? modeState.mode : undefined;
  const activeMode = preview || busy ? undefined : selectedLocationOption(cloudSharing, deviceMode);
  const run = async (work: () => Promise<void>) => { setBusy(true); setNote(''); try { await work(); } catch (e) { setNote(errorSource(e)); } finally { setBusy(false); } };
  const start = async (background: boolean) => {
    if (!app.coupleId) return;
    const result = await startSharing({ userId: app.userId, coupleId: app.coupleId }, () => void app.refresh(), background, language);
    setNote(result); await app.refresh();
  };
  const modes = [
    { id: 'foreground', title: t("Uygulama açıkken paylaş"), icon: MapPin, apply: () => start(false) },
    { id: 'background', title: t("Arka planda da paylaş"), icon: Radio, apply: () => start(true) },
    { id: 'off', title: activeMode === 'off' ? t("Paylaşım kapalı") : t("Konum paylaşımını durdur"), icon: MapPinOff,
      apply: async () => { await stopSharing(); await app.refresh(); setNote('Konum paylaşımın durduruldu.'); } },
  ] satisfies { id: LocationOption; title: string; icon: typeof MapPin; apply: () => Promise<void> }[];
  return <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}><CloseRow title={t("Sana ait kontroller")} close={busy ? () => {} : close} />
    <LanguageSelector />
    <PairStatusSettings />
    {app.data.members.length === 2 && <View style={card}>
      <Heading size={23}>{t("Profiller")}</Heading>
      {app.data.members.filter(member => member.couple_id === coupleId && pairAvatar(member)).map(member =>
        <View key={member.user_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <PairAvatar member={member} size={34} />
          <Body>{t(member.user_id === userId ? "Sen" : "Partnerin")} · {pairAvatar(member)}</Body>
        </View>)}
    </View>}
    {!app.preview && app.session?.user.emailVerified && app.coupleId && app.data.members.length === 2 &&
      <ChatPushSettings key={JSON.stringify([app.userId, app.coupleId])} uid={app.userId} pairId={app.coupleId} />}
    {app.preview && <View style={card}><Body style={{ color: C.pink }}>{t("Yerel önizleme")}</Body><Body muted>{t("Buradaki kişiler ve konumlar örnektir. Konum izni istenmez, bir partnere veri gönderilmez.")}</Body></View>}
    <View style={card}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><Radio size={20} color={C.green} /><Heading size={23}>{t("Konum paylaşımı")}</Heading></View>
      <Body>{app.preview ? t("Örnek konumlar · canlı değil") : !activeMode && locationState(own) === 'off' ? (busy ? t("Konum paylaşım ayarı güncelleniyor…") : t("Konum paylaşım durumu doğrulanamadı.")) : locationState(own) === 'off' ? t("Paylaşımın kapalı") : locationState(own) === 'stale' ? t("Konumun eski · bağlantını kontrol et") : t("Son konumun partnerinle paylaşılıyor")}</Body>
      {own?.sharing && !app.preview && <Body muted>{t("Son ölçüm:")}{' '}{relativeTime(own.captured_at, undefined, language)}{t(". Doğruluk:")}{' '}{own.accuracy ? t("yaklaşık {0} m", Math.round(own.accuracy)) : t("bilinmiyor")}.</Body>}
      <Body muted>{t("Yalnızca eşleştiğin kişi konumunu görür. Paylaşımı istediğin an durdurabilirsin. Canlı konum geçmişi tutulmaz; son ölçüm saklanır.")}</Body>
      {!app.preview && <Body muted>{t("Anı notu yazmak, konum paylaşımını açmaz.")}</Body>}
      <View accessibilityRole="radiogroup" style={{ gap: 9 }}>
        {modes.map(mode => {
          const active = mode.id === activeMode;
          const disabled = preview || busy || !coupleId;
          const ink = active ? C.white : C.pink;
          return <Pressable key={mode.id} accessibilityRole="radio"
            accessibilityState={{ checked: active, disabled, busy }} disabled={disabled}
            onPress={() => { if (!active) void run(mode.apply); }}
            style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13,
              paddingVertical: 9, borderRadius: 15, backgroundColor: active ? C.pink : C.pale, opacity: disabled && !active ? 0.62 : 1 }}>
            <mode.icon size={17} color={ink} />
            <Text style={{ flex: 1, fontSize: 13, color: ink, fontWeight: active ? '700' : '600' }}>{mode.title}</Text>
            {active && <Check size={17} color={ink} />}
          </Pressable>;
        })}
      </View>
      <Body muted style={{ fontSize: 11 }}>{t("iOS arka plan paylaşımı için geliştirme derlemesi ve “Her Zaman” izni gerekir. Güncellemeler kesintisiz takip garantisi vermez. Uygulama zorla kapatılırsa güncellemeler durabilir. Eski ölçümler haritada soluk görünür.")}</Body>
    </View>
    <View style={card}><View style={{ flexDirection: 'row', gap: 9, alignItems: 'center' }}><ShieldCheck color={C.pink} size={20} /><Heading size={23}>{t("İkinizin özel alanı")}</Heading></View><Body muted>{t("Mesajlar, anı notları ve konumlar Firebase erişim kurallarıyla korunur. Mesajlar uçtan uca şifreli değildir. Eşleşmeyi bitirmek ortak alana erişimi iki kişi için de sonlandırır.")}</Body><Body muted style={{ fontSize: 11 }}>{t("Davet kodunu yalnızca partnerinle paylaş. Mesajlar ve notlar herkese açık değildir.")}</Body></View>
    <View style={card}><Heading size={23}>{t("Gizlilik ve destek")}</Heading><Button title={t("Gizlilik politikası")} secondary onPress={() => router.push('/legal')} /><Button title={t("Kullanım koşulları")} secondary onPress={() => router.push({ pathname: '/legal', params: { page: 'terms' } })} /><Button title={t("İçerik bildir / partneri engelle")} secondary onPress={() => router.push('/report')} /></View>
    <View style={{ gap: 10 }}><Body muted>{app.preview ? t("Hesap kullanılmıyor") : app.session?.user.email}</Body><Button title={app.preview ? t("Önizlemeden çık") : t("Çıkış yap")} secondary icon={LogOut} busy={busy} onPress={() => void run(async () => { await app.exit(); close(); })} />
      {app.preview && <Button title={t("Boş başlangıcı dene")} secondary onPress={() => void run(async () => { await app.openPreview(true); close(); })} />}
      <Button title={t("Eşleşmeyi bitir")} secondary icon={Unlink} disabled={busy} onPress={() => setConfirm('disconnect')} /><Button title={app.preview ? t("Yerel önizleme verisini sil") : t("Hesabımı sil")} secondary icon={Trash2} disabled={busy} onPress={() => setConfirm('delete')} />
    </View>
    {confirm && <View style={[card, { borderColor: C.pink }]}><Heading size={22}>{confirm === 'delete' ? t("Hesabın silinsin mi?") : t("Eşleşme bitsin mi?")}</Heading><Body>{app.preview ? t("Önizlemede oluşturduğun içerikler silinir.") : confirm === 'delete' ? t("Hesabın ve kendi mesajların, anı notların ve son konumun silinir. Ortak alan iki kişi için kapanır. Bu işlem geri alınamaz.") : t("Ortak anı, sohbet ve konum alanına erişim iki kişi için de kapanır. Bu işlem geri alınamaz.")}</Body><Button title={t("Evet, devam et")} icon={Check} busy={busy} onPress={() => void run(async () => { if (confirm === 'delete') await app.deleteAccount(); else await app.disconnect(); close(); })} /><Button title={t("Vazgeç")} secondary disabled={busy} onPress={() => setConfirm(null)} /></View>}
    {!!note && <Body style={{ color: C.pink }}>{t(note)}</Body>}
    <Text style={{ color: C.muted, fontSize: 10, textAlign: 'center' }}>{t("Biz Bize · İlk çalışan sürüm · 0.1.0")}{ '\n' }{t(app.sync)}</Text>
  </ScrollView>;
}
const card = { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 21, padding: 19, gap: 13 } as const;

