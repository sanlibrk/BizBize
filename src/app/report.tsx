import { useColors } from '../components/AppearanceProvider';
import { errorSource } from '../i18n/translate';
import { useTranslation } from '../i18n/provider';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View, Linking, Platform } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { Body, Button, CloseRow, Field, Heading } from '../components/ui';
import { useApp } from '../store';
import { call, clearPhotoCache } from '../lib/api';
import { haltLocalTracking } from '../lib/location';
import { SUPPORT_EMAIL } from '../content/policies';
const reasons = [['harassment', 'Taciz veya tehdit'], ['inappropriate', 'Uygunsuz içerik'], ['privacy', 'Gizlilik ihlali'], ['other', 'Diğer']] as const;
export default function Report() {
  const C = useColors();

  const { t } = useTranslation();
  const app = useApp(), router = useRouter();
  const params = useLocalSearchParams<{ kind?: string; id?: string }>();
  const kind = params.kind === 'message' || params.kind === 'memory' ? params.kind : 'partner';
  const [reason, setReason] = useState('harassment'), [details, setDetails] = useState('');
  const [includeMedia, setIncludeMedia] = useState(false);
  const [reportId] = useState(() => Crypto.randomUUID());
  const [busy, setBusy] = useState(false), [sent, setSent] = useState(false), [blocking, setBlocking] = useState(false), [note, setNote] = useState('');
  if (!app.ready) return null;
  if (!app.preview && !app.session) return <Redirect href="/" />;
  const selected = kind === 'memory' ? app.dailyMemories?.find(row => row.id===params.id)
    : kind === 'message' ? app.data.messages.find(row => row.id===params.id) : undefined;
  const canAttachMedia = !app.preview && selected?.author_id !== app.userId && !!(selected?.photo_bytes || selected?.voice_bytes);
  const run = async (work: () => Promise<void>) => { setBusy(true); setNote(''); try { await work(); } catch (e) { setNote(errorSource(e)); } finally { setBusy(false); } };
  return <ScrollView contentContainerStyle={{ padding: 24, gap: 18 }} keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'} alwaysBounceVertical={Platform.OS === 'ios' ? true : undefined} keyboardShouldPersistTaps="handled">
    <CloseRow title={t("Güvenlik ve destek")} close={busy ? () => {} : () => router.back()} />
    <Heading size={25}>{t("Bildirim gönder")}</Heading>
    <Body>{t("Bildirim, gerekçe ve açıklamayla birlikte ilgili hesap ve metni özel inceleme kuyruğuna iletir. Konum kopyalanmaz.")}</Body>
    {app.preview && <Body>{t("Yerel önizlemede gerçek bildirim veya engelleme yapılmaz.")}</Body>}
    {reasons.map(([value, label]) => <Button key={value} title={`${reason === value ? '✓ ' : ''}${t(label)}`} secondary disabled={busy || sent} onPress={() => setReason(value)} />)}
    <Field label={t("Ek açıklama (isteğe bağlı)")} value={details} onChangeText={setDetails} multiline maxLength={1000} editable={!busy && !sent} />
    {canAttachMedia && <Pressable testID="report-include-media" accessibilityRole="checkbox"
      accessibilityState={{checked:includeMedia,disabled:busy || sent}} disabled={busy || sent}
      onPress={() => setIncludeMedia(value => !value)}
      style={{ minHeight:44, justifyContent:'center', padding:10, backgroundColor:C.pale }}>
      <Text style={{color:C.ink}}>{includeMedia ? '☑ ' : '☐ '}{t('Bildirilen fotoğrafı veya sesi yalnızca inceleme ekibiyle paylaş')}</Text>
    </Pressable>}
    <Button title={sent ? t("Bildirim alındı") : t("Bildirimi gönder")} disabled={app.preview || sent || !app.coupleId} busy={busy} onPress={() => void run(async () => { await call('reportContent', { id: reportId, kind, content_id: params.id, reason, details, includeMedia: canAttachMedia && includeMedia }); setSent(true); setNote('Bildirim özel inceleme kuyruğuna kaydedildi. Acil destek için aşağıdaki e-posta adresini kullanabilirsin.'); })} />
    <Heading size={25}>{t("Partneri engelle")}</Heading>
    <Body>{t("Engellemek ortak alanı iki kişi için kapatır ve aynı hesapla tekrar eşleşmeyi önler. Bildirim göndermek ayrı bir işlemdir.")}</Body>
    <Button title={t("Partneri engelle")} secondary disabled={app.preview || busy || !app.coupleId} onPress={() => setBlocking(true)} />
    {blocking && <View style={{ gap: 10 }}><Body>{t("Ortak erişimi kapatıp partnerini engellemek istediğinden emin misin?")}</Body><Button title={t("Evet, engelle ve ortak alanı kapat")} busy={busy} onPress={() => void run(async () => { await haltLocalTracking().catch(() => {}); await call('blockPartner'); clearPhotoCache(); await app.refresh(); router.replace('/'); })} /><Button title={t("Vazgeç")} secondary disabled={busy} onPress={() => setBlocking(false)} /></View>}
    <Body>{SUPPORT_EMAIL}</Body><Button title={t("Destek e-postası oluştur")} secondary onPress={() => void run(async () => { await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t("Biz Bize Destek"))}`); })} />
    {!!note && <Body>{t(note)}</Body>}
  </ScrollView>;
}
