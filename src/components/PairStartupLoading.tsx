import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Image, Platform, StyleSheet, View } from 'react-native';
import { Heart } from 'lucide-react-native';
import { useColors } from './AppearanceProvider';
import { Body, Button, Heading } from './ui';
import { useTranslation } from '../i18n/provider';
import { startPairPresentationClock, type PairStartupPresentation } from '../lib/pairStartupPresentation';

const rex = require('../../assets/pair-avatars/rex.png');
const teddy = require('../../assets/pair-avatars/teddy.png');

function PairIntro() {
  const C = useColors();
  const { t } = useTranslation();
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    // Stay static until the OS confirms that motion is allowed.
    if (Platform.OS === 'web') return;
    let mounted = true;
    let preferenceChanged = false;
    const animation = Animated.sequence([
      Animated.timing(pulse, { toValue: 1.16, duration: 180, useNativeDriver: true, isInteraction: false }),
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

  return <View style={styles.intro} testID="pair-startup-intro">
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('Eşleşme kontrol ediliyor')} style={styles.characters}>
      <View style={[styles.halo, { backgroundColor: C.pale }]} />
      <Heart size={23} color={C.pink} fill={C.pink} style={[styles.spark, styles.upperRight]} />
      <Heart size={16} color={C.pink} fill={C.pink} style={[styles.spark, styles.lowerLeft]} />
      <Image accessible={false} source={rex} style={styles.avatar} resizeMode="contain" />
      <Animated.View style={{ transform: [{ scale: pulse }] }}>
        <Heart size={27} color={C.pink} fill={C.pink} />
      </Animated.View>
      <Image accessible={false} source={teddy} style={styles.avatar} resizeMode="contain" />
    </View>
  </View>;
}

export default function PairStartupLoading({ unavailable, retry }: { unavailable: boolean; retry: () => void }) {
  const C = useColors();
  const { t } = useTranslation();
  const [phase, setPhase] = useState<PairStartupPresentation>('quiet');
  useEffect(() => startPairPresentationClock(setPhase), []);
  const canRetry = unavailable || phase === 'retry';

  return <View style={[styles.screen, { backgroundColor: C.cream }]}>
    {canRetry ? <View style={styles.retry}>
      <Heading size={23}>{t('Eşleşme kontrol ediliyor')}</Heading>
      <Body muted>{t('Bağlantı kurulamadı. Tekrar dene.')}</Body>
      <Button title={t('Eşleşme durumunu yenile')} onPress={retry} />
    </View> : phase === 'intro' ? <PairIntro /> : null}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  retry: { flex: 1, justifyContent: 'center', padding: 24, gap: 15 },
  intro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  characters: { width: 240, height: 170, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  avatar: { width: 88, height: 88 },
  halo: { position: 'absolute', width: 208, height: 134, borderRadius: 67, opacity: 0.72 },
  spark: { position: 'absolute', opacity: 0.52 },
  upperRight: { top: 15, right: 30, transform: [{ rotate: '17deg' }] },
  lowerLeft: { bottom: 18, left: 30, transform: [{ rotate: '-16deg' }] },
});
