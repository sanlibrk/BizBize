import React from 'react';
import { Redirect } from 'expo-router';

export default function LegacyPhotoRoute() {
  return <Redirect href="/album" />;
}
