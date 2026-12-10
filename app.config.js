module.exports = ({ config }) => {
  const bundleIdentifier = process.env.BIZBIZE_IOS_BUNDLE_IDENTIFIER || config.ios?.bundleIdentifier;
  const projectId = process.env.EAS_PROJECT_ID || config.extra?.eas?.projectId;
  const chatPush = process.env.BIZBIZE_IOS_CHAT_PUSH === 'true';
  const apns = process.env.BIZBIZE_APNS_ENV;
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
