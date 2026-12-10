module.exports = ({ config }) => {
  const bundleIdentifier = process.env.BIZBIZE_IOS_BUNDLE_IDENTIFIER || config.ios?.bundleIdentifier;
  const projectId = process.env.EAS_PROJECT_ID || config.extra?.eas?.projectId;
  const chatPush = process.env.BIZBIZE_IOS_CHAT_PUSH === 'true';
  const apns = process.env.BIZBIZE_APNS_ENV;
  if (process.env.EXPO_PUBLIC_FIREBASE_RELEASE_PUSH_QUEUE === '1' && (
    !chatPush || apns !== 'production' || bundleIdentifier !== 'com.sanlibrk.bizbize' ||
    projectId !== '50c9cb19-c56a-4ab0-904f-1f1ffd0a9ab4' ||
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID !== 'biz-bize-65c02' ||
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' ||
    process.env.EXPO_PUBLIC_FIREBASE_PILOT_QUEUE === '1'
  )) throw new Error('Release notification queue requires the exact signed BizBize production configuration.');
  if (chatPush && apns !== 'development' && apns !== 'production') {
    throw new Error('Set BIZBIZE_APNS_ENV to match the signed iOS profile before enabling chat push.');
  }
  return {
    ...config,
    ios: { ...config.ios, bundleIdentifier },
    plugins: [...(config.plugins ?? []), ...(chatPush ? [['expo-notifications', {mode:apns}]] : [])],
    extra: { ...config.extra, bizBizeChatPush: chatPush, ...(projectId ? { eas: { ...config.extra?.eas, projectId } } : {}) },
  };
};
