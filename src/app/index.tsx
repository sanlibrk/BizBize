import React from 'react';
import { Redirect } from 'expo-router';
import { useApp } from '../store';
import Auth from '../screens/Auth';
import Pairing from '../screens/Pairing';
import VerifyEmail from '../screens/VerifyEmail';
import PairStartupLoading, { StartupIntro } from '../components/PairStartupLoading';
export default function Index() {
  const app = useApp();
  if (app.startup === 'auth-loading') return <StartupIntro />;
  if (app.startup === 'sign-in') return <Auth />;
  if (app.startup === 'verify-email') return <VerifyEmail />;
  if (app.startup === 'pair-loading') return <PairStartupLoading key={app.pairCheckAttempt} unavailable={app.pairCheckUnavailable} retry={app.retryPairStartup} />;
  if (app.startup === 'pairing') return <Pairing />;
  return <Redirect href="/chat" />;
}
