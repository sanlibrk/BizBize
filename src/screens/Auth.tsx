import { useColors } from '../components/AppearanceProvider';
import type { ThemeColors } from '../lib/themePreferences';
import { LanguageSettingsShortcut } from '../components/LanguageSelector';
import { useTranslation } from '../i18n/provider';
import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { ArrowRight, Heart, LockKeyhole, ArrowLeft, MessageCircle } from 'lucide-react-native';
import { Heading, Body, Button, Field, Logo, Eyebrow } from '../components/ui';
import { useApp } from '../store';
import { isConfigured } from '../lib/firebase';
import { authMessage, signUp, signIn, sendReset } from '../lib/auth';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function Auth() {
  const C = useColors();
  const s = makes(C);

  const { t } = useTranslation();
  const app = useApp();
  const params = useLocalSearchParams<{ mode?: 'welcome' | 'signup' | 'login' | 'reset' }>();
  const router = useRouter();
  const mode = params.mode ?? 'welcome';
  const setMode = (next: 'welcome' | 'signup' | 'login' | 'reset') => router.setParams({ mode: next });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [notice, setNotice] = useState('');
  const submit = async () => {
    setBusy(true); setNotice('');
    try {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Geçerli bir e-posta adresi gir.');
      if (mode === 'reset') {
        await sendReset(email.trim());
        setNotice('Bu adrese bağlı bir hesap varsa şifre yenileme bağlantısı gönderildi. E-postadaki bağlantıyı tarayıcıda tamamla, sonra giriş yap.');
      } else {
        if (password.length < 8) throw new Error('Şifren en az 8 karakter olmalı.');
        if (mode === 'signup' && !accepted) throw new Error('Devam etmek için kullanım koşullarını kabul et.');
        if (mode === 'signup') await signUp(email.trim(), password);
        else await signIn(email.trim(), password);
      }
    } catch (e) { setNotice(authMessage(e)); }
    finally { setBusy(false); }
  };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}><ScrollView contentContainerStyle={s.page} keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'} alwaysBounceVertical={Platform.OS === 'ios' ? true : undefined} keyboardShouldPersistTaps="handled">
    <View style={s.brand}><Logo /><View style={s.pill}><Text style={s.pillText}>{t("SADECE İKİNİZE")}</Text></View></View>
    <LanguageSettingsShortcut />
    {mode === 'welcome' ? <>
      <View style={s.hero} accessible={false}>
        <View style={s.heroIcon}><MessageCircle size={28} color={C.pink} strokeWidth={1.8} /></View>
        <View style={[s.exampleBubble, s.exampleIncoming]}><Text style={s.exampleText}>{t("Bugünden bir anı bıraktım.")}</Text></View>
        <View style={[s.exampleBubble, s.exampleOutgoing]}><Heart size={15} color={C.pink} /><Text style={s.exampleText}>{t("Gördüm. İyi ki varsın.")}</Text></View>
      </View>
      <View style={{ gap: 12 }}><Heading size={34}>{t("İkinizin sohbeti.")}</Heading><Body muted>{t("Mesajlaşın, ortak anılar biriktirin. Konum paylaşımı yalnızca siz açarsanız başlar.")}</Body></View>
      <View style={{ gap: 11, marginTop: 25 }}><Button title={t("Birlikte başlayalım")} icon={ArrowRight} onPress={() => { setMode('signup'); setNotice(''); }} /><Button title={t("Zaten hesabım var")} secondary onPress={() => { setMode('login'); setNotice(''); }} /></View>
      <Pressable accessibilityRole="button" onPress={() => void app.openPreview().catch(() => app.setError('Önizleme açılamadı.'))} style={s.preview}><Text style={s.previewText}>{t("Örnek dünyayı keşfet")}{' '}<Text style={{ color: C.pink }}>↗</Text></Text><Text style={{ color: C.muted, fontSize: 10 }}>{t("Hesapsız, açıkça işaretlenmiş yerel önizleme")}</Text></Pressable>
    </> : <>
      <Pressable accessibilityRole="button" accessibilityLabel={t("Geri")} onPress={() => setMode('welcome')} style={{ marginTop: 24, alignSelf: 'flex-start' }}><ArrowLeft color={C.ink} size={22} /></Pressable>
      <View style={{ gap: 14, marginTop: 32, marginBottom: 28 }}><Eyebrow>{t("İKİNİZE AİT BİR ALAN")}</Eyebrow><Heading size={35}>{mode === 'signup' ? t("Güzel şeyler\nburada başlasın.") : mode === 'reset' ? t("Yeniden merhaba.") : t("Hoş geldin.")}</Heading><Body muted>{mode === 'signup' ? t("Hesabını oluştur, sonra davet kodunla partnerinle eşleş.") : mode === 'reset' ? t("Şifreni yenilemek için e-posta adresini gir.") : t("Ortak dünyanıza kaldığınız yerden devam edin.")}</Body></View>
      <View style={{ gap: 18 }}><Field label={t("E-posta")} value={email} onChangeText={setEmail} placeholder={t("sen@ornek.com")} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        {mode !== 'reset' && <Field label={t("Şifre")} value={password} onChangeText={setPassword} placeholder={t("En az 8 karakter")} secureTextEntry autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />}
        {!!notice && <Body style={{ color: C.pink }}>{t(notice)}</Body>}
        {!isConfigured && <View style={s.info}><Body muted>{t("Canlı hesap bağlantısı henüz kurulmadı. Uygulamayı aşağıdaki yerel önizlemeyle deneyebilirsin.")}</Body></View>}
        {mode === 'signup' && <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: accepted }} onPress={() => setAccepted(value => !value)} style={{ minHeight: 44, paddingVertical: 10 }}><Body>{accepted ? '☑' : '☐'}{' '}{t("Kullanım koşullarını kabul ediyorum; gizlilik politikasını okudum.")}</Body></Pressable>}
        <Button title={mode === 'signup' ? t("Hesap oluştur") : mode === 'reset' ? t("Yenileme bağlantısı gönder") : t("Giriş yap")} busy={busy} disabled={mode === 'signup' && !accepted} onPress={() => void submit()} />
        {mode === 'login' && <Pressable accessibilityRole="button" onPress={() => { setMode('reset'); setNotice(''); }}><Text style={s.previewText}>{t("Şifremi unuttum")}</Text></Pressable>}
        <Pressable accessibilityRole="button" onPress={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setNotice(''); }}><Text style={s.previewText}>{mode === 'signup' ? t("Hesabın var mı? Giriş yap") : t("Yeni misin? Hesap oluştur")}</Text></Pressable>
        {!isConfigured && <Button title={t("Yerel önizlemeyi aç")} secondary onPress={() => void app.openPreview()} />}
      </View>
    </>}
    <View style={{ gap: 10, marginTop: 18 }}><Pressable accessibilityRole="link" onPress={() => router.push('/legal')} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={s.previewText}>{t("Gizlilik politikası")}</Text></Pressable><Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/legal', params: { page: 'terms' } })} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={s.previewText}>{t("Kullanım koşulları ve destek")}</Text></Pressable></View>
    <View style={s.privacy}><LockKeyhole size={12} color={C.muted} /><Text style={{ color: C.muted, fontSize: 10 }}>{t("İki kişilik alan. Konum paylaşımı senin kontrolünde.")}</Text></View>
  </ScrollView></KeyboardAvoidingView>;
}
const makes = (C: ThemeColors) => StyleSheet.create({ page: { padding: 27, flexGrow: 1, backgroundColor: C.cream }, brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }, pill: { backgroundColor: C.pale, borderRadius: 20, padding: 8 }, pillText: { color: C.pink, fontSize: 8, letterSpacing: 1.2, fontWeight: '600' }, hero: { marginTop: 24, marginBottom: 24, padding: 18, backgroundColor: C.pale, borderRadius: 22, gap: 10 }, heroIcon: { alignSelf: 'flex-start', padding: 9, backgroundColor: C.white, borderRadius: 13 }, exampleBubble: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '90%', paddingVertical: 9, paddingHorizontal: 12, borderRadius: 17 }, exampleIncoming: { alignSelf: 'flex-start', backgroundColor: C.white, borderBottomLeftRadius: 5 }, exampleOutgoing: { alignSelf: 'flex-end', backgroundColor: C.pale, borderBottomRightRadius: 5 }, exampleText: { fontSize: 15, color: C.ink, flexShrink: 1 }, preview: { alignItems: 'center', gap: 6, paddingTop: 21 }, previewText: { fontSize: 12, color: C.ink, textAlign: 'center' }, privacy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 29 }, info: { backgroundColor: C.pale, borderRadius: 14, padding: 14 } });

