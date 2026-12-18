import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Image, Platform, StyleSheet, View } from 'react-native';
import { useColors } from './AppearanceProvider';
import { Body, Button, Heading } from './ui';
import { useTranslation } from '../i18n/provider';
import { schedulePairRetry } from '../lib/pairStartupPresentation';

const artwork = require('../../assets/pair-launch.png');

export function StartupIntro({ checkingPair = false }: { checkingPair?: boolean }) {
  const C = useColors();
  const { t } = useTranslation();
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    // Stay static until the OS confirms that motion is allowed.
    if (Platform.OS === 'web') return;
    let mounted = true;
    let preferenceChanged = false;
    const animation = Animated.sequence([
      Animated.timing(pulse, { toValue: 1.045, duration: 180, useNativeDriver: true, isInteraction: false }),
      Animated.timing(pulse, { toValue: 1, duration: 260, useNativeDriver: true, isInteraction: false }),
    ]);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      preferenceChanged = true;
      if (reduced) {
        animation.stop();
        pulse.setValue(1);
      }
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (mounted && !preferenceChanged && !reduced) animation.start();
    }).catch(() => { /* Keep the static illustration if the preference is unavailable. */ });
    return () => {
      mounted = false;
      subscription.remove();
      animation.stop();
    };
  }, [pulse]);

  return <View accessible accessibilityRole="progressbar"
    accessibilityLabel={t(checkingPair ? 'Eşleşme kontrol ediliyor' : 'Biz Bize')}
    style={[styles.intro, { backgroundColor: C.cream }]}
    testID={checkingPair ? 'pair-startup-intro' : 'auth-startup-intro'}>
    <Animated.View style={{ transform: [{ scale: pulse }] }}>
      <Image accessible={false} source={artwork} style={styles.artwork} resizeMode="contain" fadeDuration={0} />
    </Animated.View>
  </View>;
}

export default function PairStartupLoading({ unavailable, retry }: { unavailable: boolean; retry: () => void }) {
  const C = useColors();
  const { t } = useTranslation();
  const [slow, setSlow] = useState(false);
  useEffect(() => schedulePairRetry(() => setSlow(true)), []);
  if (!unavailable && !slow) return <StartupIntro checkingPair />;

  return <View style={[styles.retry, { backgroundColor: C.cream }]}>
    <Heading size={23}>{t('Eşleşme kontrol ediliyor')}</Heading>
    <Body muted>{t('Bağlantı kurulamadı. Tekrar dene.')}</Body>
    <Button title={t('Eşleşme durumunu yenile')} onPress={retry} />
  </View>;
}

const styles = StyleSheet.create({
  retry: { flex: 1, justifyContent: 'center', padding: 24, gap: 15 },
  intro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  artwork: { width: 240, height: 240 },
});
