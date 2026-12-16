import { useColors } from '../components/AppearanceProvider';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useApp } from '../store';
import Auth from '../screens/Auth';
import Pairing from '../screens/Pairing';
import VerifyEmail from '../screens/VerifyEmail';
import PairStartupLoading from '../components/PairStartupLoading';
export default function Index() {
  const C = useColors();

  const app = useApp();
  if (app.startup === 'auth-loading') return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color={C.pink} /></View>;
  if (app.startup === 'sign-in') return <Auth />;
  if (app.startup === 'verify-email') return <VerifyEmail />;
  if (app.startup === 'pair-loading') return <PairStartupLoading key={app.pairCheckAttempt} unavailable={app.pairCheckUnavailable} retry={app.retryPairStartup} />;
  if (app.startup === 'pairing') return <Pairing />;
  return <Redirect href="/chat" />;
}
