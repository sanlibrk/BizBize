const toneAssets = Object.values(require('./config/chat-push-tones.json')).filter(name => name.endsWith('.wav')).map(name => './assets/notification-tones/' + name);
const { withInfoPlist } = require('expo/config-plugins');

module.exports = ({ config }) => {
  if (process.env.BIZBIZE_IOS_RELEASE_SCOPE === 'core-1219' && (
    process.env.EXPO_PUBLIC_FIREBASE_CHAT_MUTATIONS !== '0' ||
    process.env.BIZBIZE_CHAT_MUTATION_RULES_ACKNOWLEDGED !== '0' ||
    process.env.EXPO_PUBLIC_BIZBIZE_VIEW_ONCE !== '0' ||
    (process.env.EXPO_PUBLIC_BIZBIZE_VIEW_ONCE_ORIGIN ?? '') !== ''
  )) throw new Error('The BizBize core release excludes chat mutations and view-once photos.');
  const bundleIdentifier = process.env.BIZBIZE_IOS_BUNDLE_IDENTIFIER || config.ios?.bundleIdentifier;
  const projectId = process.env.EAS_PROJECT_ID || config.extra?.eas?.projectId;
  const chatPush = process.env.BIZBIZE_IOS_CHAT_PUSH === 'true';
  const chatPushTones = chatPush && process.env.BIZBIZE_CHAT_PUSH_TONES === 'true';
  if (chatPushTones && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && process.env.BIZBIZE_PUSH_TONE_ROLLOUT_ACKNOWLEDGED !== '1') {
    throw new Error('Verify production push tone rules and relay with a signed candidate before enabling notification tone settings.');
  }
  const pushContentPreview = chatPush && process.env.BIZBIZE_PUSH_CONTENT_PREVIEW === 'true';
  if (pushContentPreview && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && process.env.BIZBIZE_PUSH_PREVIEW_ROLLOUT_ACKNOWLEDGED !== '1') {
    throw new Error('Verify the exact opt-in message-preview Rules and private release relay before enabling previews.');
  }
  const apns = process.env.BIZBIZE_APNS_ENV;
  const storePush = chatPush && apns === 'production' && process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '0';
  const voice = process.env.EXPO_PUBLIC_FIREBASE_VOICE_NOTES === '1';
  if (voice && process.env.EXPO_PUBLIC_FIREBASE_PRODUCT !== 'spark-notes') {
    throw new Error('Voice notes require the Spark Notes Firestore backend.');
  }
  if (voice && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && (process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1'
        || process.env.BIZBIZE_VOICE_RULES_ACKNOWLEDGED !== '1')) {
    throw new Error('Verify the deployed, backward-compatible voice rules/index and acknowledge the production voice gate before archiving.');
  }
  const photos = process.env.EXPO_PUBLIC_FIREBASE_PRIVATE_PHOTOS === '1';
  if (photos && process.env.EXPO_PUBLIC_FIREBASE_PRODUCT !== 'spark-notes') {
    throw new Error('Private photos require the Spark Notes Firestore backend.');
  }
  if (photos && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && (process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1'
        || process.env.BIZBIZE_PHOTO_RULES_ACKNOWLEDGED !== '1')) {
    throw new Error('Verify the deployed, backward-compatible private photo/media report rules and indexes before archiving.');
  }
  const caption = process.env.EXPO_PUBLIC_BIZBIZE_PHOTO_CAPTION === '1';
  const receipts = process.env.EXPO_PUBLIC_BIZBIZE_DELIVERY_RECEIPTS === '1';
  const spark = process.env.EXPO_PUBLIC_FIREBASE_PRODUCT === 'spark-notes';
  const liveFirestore = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02';
  if (caption && (!photos || !spark || (liveFirestore && (
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' || process.env.BIZBIZE_PHOTO_CAPTION_RULES_ACKNOWLEDGED !== '1'
  )))) throw new Error('Photo captions require the verified Spark Notes photo rules.');
  if (receipts && (!spark || (liveFirestore && (
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' || process.env.BIZBIZE_DELIVERY_RULES_ACKNOWLEDGED !== '1'
  )))) throw new Error('Delivery receipts require the verified Spark Notes receipt rules.');
  if (process.env.EXPO_PUBLIC_FIREBASE_CHAT_MUTATIONS === '1' && (!spark || (liveFirestore && (
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' || process.env.BIZBIZE_CHAT_MUTATION_RULES_ACKNOWLEDGED !== '1'
  )))) throw new Error('Chat mutations require the verified Spark Notes mutation rules.');
  const pairProfiles = process.env.EXPO_PUBLIC_BIZBIZE_PAIR_PROFILE === '1';
  if (pairProfiles && (!spark || (liveFirestore && (
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' || process.env.BIZBIZE_PAIR_PROFILE_RULES_ACKNOWLEDGED !== '1'
  )))) throw new Error('Verify production pair profile Rules and the avatar index exemption before enabling shared profiles.');
  const presence = process.env.EXPO_PUBLIC_BIZBIZE_SPARK_PRESENCE === '1';
  if (presence && process.env.EXPO_PUBLIC_FIREBASE_PRODUCT !== 'spark-notes') {
    throw new Error('Private chat status requires the Spark Notes Firestore backend.');
  }
  if (presence && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && (process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1'
        || process.env.BIZBIZE_PRESENCE_RULES_ACKNOWLEDGED !== '1')) {
    throw new Error('Verify the deployed, backward-compatible private chat status rules before archiving.');
  }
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
  const result = {
    ...config,
    ios: { ...config.ios, bundleIdentifier },
    plugins: [...(config.plugins ?? []), ...(chatPush ? [['expo-notifications', {mode:apns, ...(chatPushTones ? {sounds:toneAssets} : {})}]] : [])],
    extra: { ...config.extra, bizBizeChatPush: chatPush, bizBizeChatPushTones: chatPushTones, bizBizePushContentPreview:pushContentPreview, ...(projectId ? { eas: { ...config.extra?.eas, projectId } } : {}) },
  };
  // Image Picker explicitly disables microphone access; the voice-only mod reinstates the prompt
  // after all static plugins have run, and only when voice is enabled at build time.
  return withInfoPlist(result, config => {
    if (storePush) {
      // The shipping client uses HTTPS; do not inherit Expo's local-development exceptions.
      config.modResults.NSAppTransportSecurity = { NSAllowsArbitraryLoads: false };
    }
    if (voice) config.modResults.NSMicrophoneUsageDescription =
      'Bu izin, kayıt düğmesine dokunduğunda sesli mesaj veya sesli anı kaydetmek için kullanılır.';
    if (photos) config.modResults.NSCameraUsageDescription =
      'Partnerine göndermek için fotoğraf çekmeyi seçtiğinde kamera kullanılır. Fotoğraf onaylamadan gönderilmez.';
    if (photos) config.modResults.NSPhotoLibraryUsageDescription =
      "İzin verdiğin son fotoğrafları kamera ekranında göstermek için kullanılır. Fotoğraflar seçip onaylamadan gönderilmez.";
    return config;
  });
};
