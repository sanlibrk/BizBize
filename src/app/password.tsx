import { useTranslation } from '../i18n/provider';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Body, Button, CloseRow, Field } from '../components/ui';
import { authMessage, changePassword } from '../lib/auth';
import { useApp } from '../store';
export default function PasswordRoute() {
  const { t } = useTranslation();
  const app = useApp(); const router = useRouter();
  const { oobCode } = useLocalSearchParams<{ oobCode?: string }>();
  const [password, setPassword] = useState(''); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  if (!app.ready) return null;
  if (!app.session && !oobCode) return <Redirect href="/" />;
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={{ flexGrow: 1, padding: 26, gap: 22 }} keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'} alwaysBounceVertical={Platform.OS === 'ios' ? true : undefined} keyboardShouldPersistTaps="handled"><CloseRow title={t("Yeni şifreni belirle")} close={() => router.replace('/')} /><Field label={t("Yeni şifre")} value={password} onChangeText={setPassword} secureTextEntry placeholder={t("En az 8 karakter")} /><Body>{t(note)}</Body><Button title={t("Şifreyi kaydet")} busy={busy} onPress={() => {
    if (password.length < 8) { setNote('Şifren en az 8 karakter olmalı.'); return; }
    setBusy(true);
    void changePassword(password, oobCode).then(() => { setPassword(''); router.replace('/'); }).catch(error => setNote(authMessage(error))).finally(() => setBusy(false));
  }} /></ScrollView></KeyboardAvoidingView>;
}
