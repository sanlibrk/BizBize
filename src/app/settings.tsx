import React from 'react';
import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { LanguageSelector } from '../components/LanguageSelector';
import { CloseRow } from '../components/ui';
import { useTranslation } from '../i18n/provider';
import { useApp } from '../store';
import Settings from '../screens/Settings';
export default function SettingsRoute() {
  const app = useApp(); const router = useRouter();
  const { t } = useTranslation();
  const close = () => router.canGoBack() ? router.back() : router.replace('/');
  if (!app.ready) return null;
  if (!app.preview && app.startup !== 'chat') return <ScrollView contentContainerStyle={{ padding: 24, gap: 12 }}>
    <CloseRow title={t('Ayarlar')} close={close} />
    <LanguageSelector />
  </ScrollView>;
  return <Settings close={close} />;
}
