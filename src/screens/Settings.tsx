import { errorSource } from '../i18n/translate';
import { ChatPushSettings } from '../components/ChatPushSettings';
import { LanguageSelector } from '../components/LanguageSelector';
import { useTranslation } from '../i18n/provider';
import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, View, Text } from 'react-native';
import { MapPin, ShieldCheck, LogOut, Radio, Trash2, Unlink, Check } from 'lucide-react-native';
import { useApp } from '../store';
import { startSharing, stopSharing } from '../lib/location';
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
  const run = async (work: () => Promise<void>) => { setBusy(true); setNote(''); try { await work(); } catch (e) { setNote(errorSource(e)); } finally { setBusy(false); } };
  const start = async (background: boolean) => {
    if (!app.coupleId) return;
    const result = await startSharing({ userId: app.userId, coupleId: app.coupleId }, () => void app.refresh(), background, language);
    setNote(result); await app.refresh();
  };
  return <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}><CloseRow title={t("Sana ait kontroller")} close={busy ? () => {} : close} />
    <LanguageSelector />
    {!app.preview && app.session?.user.emailVerified && app.coupleId && app.data.members.length === 2 &&
      <ChatPushSettings key={JSON.stringify([app.userId, app.coupleId])} uid={app.userId} pairId={app.coupleId} />}
    {app.preview && <View style={card}><Body style={{ color: C.pink }}>{t("Yerel önizleme")}</Body><Body muted>{t("Buradaki kişiler ve konumlar örnektir. Konum izni istenmez, bir partnere veri gönderilmez.")}</Body></View>}
    <View style={card}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><Radio size={20} color={C.green} /><Heading size={23}>{t("Konum paylaşımı")}</Heading></View>
      <Body>{app.preview ? t("Örnek konumlar · canlı değil") : locationState(own) === 'off' ? t("Paylaşımın kapalı") : locationState(own) === 'stale' ? t("Konumun eski · bağlantını kontrol et") : t("Son konumun partnerinle paylaşılıyor")}</Body>
      {own?.sharing && !app.preview && <Body muted>{t("Son ölçüm:")}{' '}{relativeTime(own.captured_at, undefined, language)}{t(". Doğruluk:")}{' '}{own.accuracy ? t("yaklaşık {0} m", Math.round(own.accuracy)) : t("bilinmiyor")}.</Body>}
      <Body muted>{t("Yalnızca eşleştiğin kişi konumunu görür. Paylaşımı istediğin an durdurabilirsin. Canlı konum geçmişi tutulmaz; son ölçüm saklanır.")}</Body>
      {!app.preview && <Body muted>{t("Anı notu yazmak, konum paylaşımını açmaz.")}</Body>}
      <Button title={t("Uygulama açıkken paylaş")} icon={MapPin} busy={busy} disabled={app.preview} onPress={() => void run(() => start(false))} />
      <Button title={t("Arka planda da paylaş")} icon={Radio} secondary busy={busy} disabled={app.preview} onPress={() => void run(() => start(true))} />
      <Button title={t("Konum paylaşımını durdur")} secondary busy={busy} disabled={app.preview} onPress={() => void run(async () => { await stopSharing(); await app.refresh(); setNote('Konum paylaşımın durduruldu.'); })} />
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

