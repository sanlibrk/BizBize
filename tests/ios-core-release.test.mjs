import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = JSON.parse(read('../app.json')).expo;
const { build } = JSON.parse(read('../eas.json'));
const mergedEnvironment = name => {
  const { extends: parent, env } = build[name];
  return { ...(parent ? mergedEnvironment(parent) : {}), ...env };
};
const env = mergedEnvironment('ios-store-core-1219');
function evaluateConfig(environment) {
  const module = {};
  runInNewContext(read('../app.config.js'), {
    module,
    process: { env: environment },
    require(name) {
      if (name === 'expo/config-plugins') return { withInfoPlist: config => config };
      assert.equal(name, './config/chat-push-tones.json');
      return JSON.parse(read('../config/chat-push-tones.json'));
    }
  });
  return module.exports({ config: app });
}
test('core release preserves app identity and the regular media and messaging configuration', () => {
  const result = evaluateConfig(env);
  assert.equal(result.ios.bundleIdentifier, 'com.sanlibrk.bizbize');
  assert.equal(result.ios.supportsTablet, true);
  assert.equal(result.extra.bizBizeChatPush, true);
  assert.equal(env.EXPO_PUBLIC_FIREBASE_PRODUCT, 'spark-notes');
  assert.equal(env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS, '0');
  assert.equal(env.EXPO_PUBLIC_FIREBASE_PRIVATE_PHOTOS, '1');
  assert.equal(env.EXPO_PUBLIC_FIREBASE_VOICE_NOTES, '1');
  assert.equal(env.EXPO_PUBLIC_BIZBIZE_PHOTO_CAPTION, '1');
});
test('core release configuration rejects attempts to re-enable deferred features', () => {
  for (const override of [
    { EXPO_PUBLIC_FIREBASE_CHAT_MUTATIONS: '1' },
    { BIZBIZE_CHAT_MUTATION_RULES_ACKNOWLEDGED: '1' },
    { EXPO_PUBLIC_BIZBIZE_VIEW_ONCE: '1' },
    { EXPO_PUBLIC_BIZBIZE_VIEW_ONCE_ORIGIN: 'https://example.invalid' },
    { EXPO_PUBLIC_FIREBASE_CHAT_MUTATIONS: undefined },
    { EXPO_PUBLIC_BIZBIZE_VIEW_ONCE: undefined },
  ]) assert.throws(() => evaluateConfig({ ...env, ...override }), /core release excludes/);
});
