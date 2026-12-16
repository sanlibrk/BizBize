import { useColors } from './AppearanceProvider';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Body, Button, Heading } from './ui';
import { useTranslation } from '../i18n/provider';

export default function PairStartupLoading({ unavailable, retry }: { unavailable: boolean; retry: () => void }) {
  const C = useColors();

  const { t } = useTranslation();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timeout = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timeout);
  }, []);
  const canRetry = unavailable || slow;
  return <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 15, backgroundColor: C.cream }}>
    {!canRetry && <ActivityIndicator accessibilityLabel={t("Eşleşme kontrol ediliyor")} color={C.pink} />}
    <Heading size={23}>{t("Eşleşme kontrol ediliyor")}</Heading>
    {canRetry && <>
      <Body muted>{t("Bağlantı kurulamadı. Tekrar dene.")}</Body>
      <Button title={t("Eşleşme durumunu yenile")} onPress={() => { setSlow(false); retry(); }} />
    </>}
  </View>;
}
