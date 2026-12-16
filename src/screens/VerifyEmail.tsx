import { LanguageSettingsShortcut } from '../components/LanguageSelector';
import { useTranslation } from '../i18n/provider';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Body, Button, Heading, Logo } from '../components/ui';
import { authMessage, refreshVerification, resendVerification } from '../lib/auth';
import { useApp } from '../store';
export default function VerifyEmail() {
  const { t } = useTranslation();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const app = useApp(); const [busy, setBusy] = useState(false); const [note, setNote] = useState('');
  const run = async (action: () => Promise<void>) => { setBusy(true); setNote(''); try { await action(); } catch (error) { setNote(authMessage(error)); } finally { setBusy(false); } };
  return <ScrollView contentContainerStyle={{ padding: 28, gap: 24 }}><Logo /><LanguageSettingsShortcut /><Heading>{t("E-postanı doğrula.")}</Heading><Body>{t("{0} adresine gelen Firebase doğrulama bağlantısını tarayıcıda aç. Sonra buradaki düğmeyle devam et.", app.session?.user.email ?? "")}</Body><Button title={t("E-postamı doğruladım")} busy={busy} onPress={() => void run(refreshVerification)} /><Button title={t("Doğrulama e-postasını yeniden gönder")} secondary busy={busy} onPress={() => void run(async () => { await resendVerification(); setNote('Yeni doğrulama bağlantısı gönderildi.'); })} /><Body>{t(note)}</Body><Button title={t("Gizlilik politikası")} secondary onPress={() => router.push('/legal')} /><Button title={t("Çıkış yap")} secondary busy={busy} onPress={() => void run(app.exit)} /><Button title={t("Hesabımı sil")} secondary disabled={busy} onPress={() => setDeleting(true)} />{deleting && <View style={{ gap: 12 }}><Body>{t("Doğrulanmamış hesabın kalıcı olarak silinsin mi? Bu işlem geri alınamaz.")}</Body><Button title={t("Evet, hesabımı sil")} busy={busy} onPress={() => void run(app.deleteAccount)} /><Button title={t("Vazgeç")} secondary disabled={busy} onPress={() => setDeleting(false)} /></View>}</ScrollView>;
}

