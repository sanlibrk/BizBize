import { useColors } from '../components/AppearanceProvider';
import { errorSource } from '../i18n/translate';
import { LanguageSettingsShortcut } from '../components/LanguageSelector';
import { useTranslation } from '../i18n/provider';
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Share, Platform, KeyboardAvoidingView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Copy, HeartHandshake, Link, LogOut, RefreshCw } from 'lucide-react-native';
import { Button, Field, Heading, Body, Eyebrow, Logo } from '../components/ui';
import { call } from '../lib/api';
import { isSparkNotes } from '../lib/firebase';
import { useApp } from '../store';
import { formatInviteCode, inviteExpired, isValidInviteCode, normalizeInviteCode, type PairInvite } from '../lib/invites';

export default function Pairing() {
  const C = useColors();

  const { t } = useTranslation();
  const app = useApp();
  const { top } = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const [legacyInvite, setLegacyInvite] = useState<PairInvite | null>(null);
  // Spark confirms invitations through the signed-in owner's live startup check.
  const invite = isSparkNotes ? app.pendingInvite : legacyInvite;
  const [now, setNow] = useState(Date.now);
  const [confirmReset, setConfirmReset] = useState(false);
  const currentInvite = invite && !inviteExpired(invite.expires_at, now) ? invite : null;
  const validCode = isValidInviteCode(code);
  useEffect(() => {
    if (!invite) return;
    const untilExpiry = Date.parse(invite.expires_at) - Date.now();
    const timer = setTimeout(() => setNow(Date.now()), Number.isFinite(untilExpiry) ? Math.max(0, untilExpiry) : 0);
    return () => clearTimeout(timer);
  }, [invite]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [deleting, setDeleting] = useState(false);
  const run = async (work: () => Promise<void>) => { setBusy(true); setNote(''); try { await work(); } catch (e) { setNote(errorSource(e)); } finally { setBusy(false); } };
  const createInvite = () => run(async () => {
    const result = await call<PairInvite>('createInvite');
    if (!isSparkNotes) setLegacyInvite(result);
    setNow(Date.now());
    setConfirmReset(false);
    await app.refresh();
  });
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={top}><ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingVertical: 24 }} keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'} alwaysBounceVertical={Platform.OS === 'ios' ? true : undefined} keyboardShouldPersistTaps="handled"><View style={{ width: '100%', maxWidth: 620, alignSelf: 'center', gap: 16 }}><Logo />
    <View style={{ backgroundColor: C.pale, alignSelf: 'center', padding: 16, borderRadius: 60, marginTop: 2 }}><HeartHandshake size={42} strokeWidth={1.2} color={C.pink} /></View>
    <LanguageSettingsShortcut />
    <Eyebrow>{t("İKİ KİŞİ, BİR DÜNYA")}</Eyebrow><Heading size={36}>{t("Birbirinizi bulun.")}</Heading><Body muted>{t("Biriniz davet kodu oluştursun, diğeriniz kodu girsin. Ortak alanınız yalnızca ikinize açılır.")}</Body>
    {currentInvite && <View testID="pair-invite-confirmed" style={{ padding: 20, borderWidth: 1, borderColor: C.line, borderRadius: 20, backgroundColor: C.white, gap: 14 }}>
      <Heading size={21}>{t("Davetin hazır")}</Heading>
      <Text selectable accessibilityLabel={t("Davet kodu")} style={{ textAlign: 'center', color: C.pink, fontSize: 26, letterSpacing: 3, fontWeight: '600' }}>{formatInviteCode(currentInvite.code)}</Text>
      <Body muted>{t("Bu kodu yalnızca partnerine gönder. Kendi hesabıyla giriş yapıp davet kodunu girmesi yeterli.")}</Body>
      <Button title={t("Davet kodunu paylaş")} icon={Link} disabled={busy} onPress={() => void run(async () => { await Share.share({ message: t("Biz Bize’de eşleşmek için davet kodum: {0}", currentInvite.code) }); })} />
      <Button title={t("Kodu kopyala")} secondary icon={Copy} disabled={busy} onPress={() => void run(async () => { await Clipboard.setStringAsync(currentInvite.code); setNote('Kod kopyalandı. Partnerinin hesabında bu kodu girin.'); })} />
      <Body muted>{t("24 saat geçerli. Yalnızca partnerinle paylaş. Yeni kod oluşturmak eski kodu iptal eder.")}</Body>
    </View>}
    {invite && !currentInvite && <Body>{t("Bu davet kodunun süresi doldu. Eşleşmek için yeni bir kod oluştur.")}</Body>}
    <View style={{ gap: 10 }}>
      {!app.coupleId && !invite
        ? <Button title={t("Davet kodu oluştur")} busy={busy} icon={Link} onPress={() => void createInvite()} />
        : confirmReset ? <>
          <Body>{t("Yeni kod oluşturursan önceki davet artık kullanılamaz.")}</Body>
          <Button title={t("Yeni kod oluştur")} busy={busy} onPress={() => void createInvite()} />
          <Button title={t("Vazgeç")} secondary disabled={busy} onPress={() => setConfirmReset(false)} />
        </> : <Button title={t("Yeni kod oluştur")} secondary disabled={busy} onPress={() => setConfirmReset(true)} />}
      {!!note && <View accessibilityRole="alert"><Body style={{ color: C.pink }}>{t(note)}</Body></View>}
      {(isSparkNotes || (!app.coupleId && !invite)) && <>
        <View style={{ height: 1, backgroundColor: C.line }} />
        <Field label={t("Partnerinin davet kodu")} placeholder={t("12 karakterlik kod")} autoCapitalize="characters" autoCorrect={false} value={code} onChangeText={setCode} maxLength={23} testID="pair-partner-code" />
        {!!code && !validCode && <Body muted>{t("Kod 12 karakter olmalı; A–F harfleri ve rakamlar kullanılabilir.")}</Body>}
        <Button title={t("Eşleş ve devam et")} secondary busy={busy} disabled={!validCode || busy} onPress={() => void run(async () => {
          if (!validCode) return;
          await call('joinPair', { code: normalizeInviteCode(code) });
          await app.refresh();
        })} />
      </>}
    </View>
    {(!!app.coupleId || !!invite) && <>
      <Heading size={22}>{t("Eşleşme bekleniyor")}</Heading>
      <Body muted>{t("Partnerinin katılmasını bekliyoruz. Katıldığında ortak haritanız açılır.")}</Body>
      <Button title={t("Eşleşme durumunu yenile")} secondary icon={RefreshCw} busy={busy} onPress={() => void run(app.refresh)} />
      {!currentInvite && !invite && <Body muted>{t("Daha önce oluşturduğun kod bu ekranda gösterilmiyorsa yeni bir davet oluşturabilirsin.")}</Body>}
      {app.coupleId && <Button title={t("Davetimi iptal et")} secondary disabled={busy} onPress={() => void run(async () => { await app.disconnect(); setLegacyInvite(null); setConfirmReset(false); })} />}
    </>}
    <Body muted style={{ fontSize: 11 }}>{t(app.sync)}</Body><Button title={t("Çıkış yap")} icon={LogOut} secondary onPress={() => void run(app.exit)} />
    <Button title={t("Hesabımı sil")} secondary disabled={busy} onPress={() => setDeleting(true)} />
    {deleting && <View style={{ gap: 12 }}><Body>{t("Hesabın ve varsa ortak alanınız kalıcı olarak silinsin mi? Bu işlem geri alınamaz.")}</Body><Button title={t("Evet, hesabımı sil")} busy={busy} onPress={() => void run(app.deleteAccount)} /><Button title={t("Vazgeç")} secondary onPress={() => setDeleting(false)} /></View>}
  </View></ScrollView></KeyboardAvoidingView>;
}
