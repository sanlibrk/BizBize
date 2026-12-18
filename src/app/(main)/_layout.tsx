import React from 'react';
import { Redirect, Slot } from 'expo-router';
import { useApp } from '../../store';
import PairStartupLoading, { StartupIntro } from '../../components/PairStartupLoading';
export default function MainLayout() {
  const app = useApp();
  if (app.startup === 'auth-loading') return <StartupIntro />;
  if (app.startup === 'pair-loading') return <PairStartupLoading key={app.pairCheckAttempt} unavailable={app.pairCheckUnavailable} retry={app.retryPairStartup} />;
  if (app.startup !== 'chat') return <Redirect href="/" />;
  return <Slot />;
}
