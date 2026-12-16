import { useTranslation } from '../i18n/provider';
import React from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Body, Button, CloseRow, Heading } from '../components/ui';
import { POLICY_VERSION, privacySections, termsSections, SUPPORT_EMAIL } from '../content/policies';
import { notificationPreviewPrivacy } from '../content/privacy-addendum';
export default function Legal() {
  const { t } = useTranslation();
  const router = useRouter();
  const { page } = useLocalSearchParams<{ page?: string }>();
  const terms = page === 'terms';
  const [error, setError] = React.useState(false);
  return <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}>
    <CloseRow title={terms ? t("Kullanım koşulları") : t("Gizlilik politikası")} close={() => router.back()} />
    <Body muted>{t("Son güncelleme:")}{' '}{POLICY_VERSION}</Body>
    {(terms ? termsSections : [...privacySections,notificationPreviewPrivacy]).map(([title, text]) => <View key={title} style={{ gap: 8 }}><Heading size={23}>{t(title)}</Heading><Body>{t(text)}</Body></View>)}
    <Button title={t("Destek e-postası oluştur")} secondary onPress={() => { void Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t("Biz Bize Destek"))}`).catch(() => setError(true)); }} />
    {error && <Body>{t("E-posta uygulaması açılamadı. {0} adresine yazabilirsin.", SUPPORT_EMAIL)}</Body>}
  </ScrollView>;
}
