// Fail CI on missing permission declarations; never print the resolved app config.
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const result = spawnSync(process.execPath, ['node_modules/expo/bin/cli', 'config', '--type', 'introspect', '--json'], { encoding: 'utf8', timeout: 60000 });
if (result.status !== 0) throw new Error('Expo native config introspection failed.');
const config = JSON.parse(result.stdout);
const plist = config._internal?.modResults?.ios?.infoPlist;
if (process.env.BIZBIZE_CHAT_PUSH_TONES === 'true') {
  assert.equal(config.extra?.bizBizeChatPushTones, true, 'Sound picker is off in the resolved build');
  if (process.env.BIZBIZE_PUSH_CONTENT_PREVIEW === 'false')
    assert.equal(config.extra?.bizBizePushContentPreview, false, 'The sound-only archive must not enable message previews');
}

assert.ok(plist?.UIBackgroundModes?.includes('location'), 'Missing background location mode');
assert.ok(plist?.NSLocationWhenInUseUsageDescription, 'Missing foreground purpose string');
assert.ok(plist?.NSLocationAlwaysAndWhenInUseUsageDescription, 'Missing background purpose string');
const permissionFlags = {
  NSCameraUsageDescription: process.env.EXPO_PUBLIC_FIREBASE_PRIVATE_PHOTOS === '1',
  NSPhotoLibraryUsageDescription: process.env.EXPO_PUBLIC_FIREBASE_PRIVATE_PHOTOS === '1',
  NSMicrophoneUsageDescription: process.env.EXPO_PUBLIC_FIREBASE_VOICE_NOTES === '1',
};
for (const [permission, enabled] of Object.entries(permissionFlags)) {
  if (!enabled) {
    assert.equal(plist?.[permission], undefined, `Unexpected ${permission} without its feature`);
    continue;
  }
  assert.ok(plist?.[permission]?.trim(), `Missing purpose for ${permission}`);
  for (const locale of ['tr', 'en', 'de']) {
    assert.equal(config.locales?.[locale], `./locales/${locale}.json`);
    const messages = JSON.parse(readFileSync(new URL(`../locales/${locale}.json`, import.meta.url)));
    assert.ok(messages.ios?.[permission]?.trim(), `Missing ${locale} purpose for ${permission}`);
  }
}
if (process.env.BIZBIZE_IOS_CHAT_PUSH === 'true' && process.env.BIZBIZE_APNS_ENV === 'production' &&
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '0') {
  assert.deepEqual(plist?.NSAppTransportSecurity, { NSAllowsArbitraryLoads: false });
  assert.equal(config._internal.modResults.ios.entitlements?.['aps-environment'], 'production');
}
assert.equal(plist?.NSPhotoLibraryAddUsageDescription, undefined, 'Photo write permission must not be present in the Spark notes build');
assert.equal(plist?.NSFaceIDUsageDescription, undefined, 'Unused Face ID permission must not be present');
assert.equal(plist?.NSMotionUsageDescription, undefined, 'Unused motion permission must not be present');
assert.equal(plist?.NSLocationAlwaysUsageDescription, undefined, 'Unused legacy location permission must not be present');
assert.equal(plist?.NSLocationTemporaryUsageDescriptionDictionary?.ExpoLocationFullAccuracy, undefined, 'Unused temporary precise-location prompt must not be present');
assert.equal(config.ios?.privacyManifests?.NSPrivacyTracking, false);
console.log('Native permission configuration and tracking declaration checked. Signed binary SDK manifests still require review.');
