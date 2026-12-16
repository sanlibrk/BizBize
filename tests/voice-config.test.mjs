import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const config = createRequire(import.meta.url)('../app.config.js');
test('Voice and private chat status production archive rejects missing rollout verification and simulator production override', () => {
  const keys = ['EXPO_PUBLIC_FIREBASE_VOICE_NOTES','EXPO_PUBLIC_FIREBASE_PRODUCT','EXPO_PUBLIC_FIREBASE_PROJECT_ID',
    'EXPO_PUBLIC_FIREBASE_USE_EMULATORS','BIZBIZE_VOICE_RULES_ACKNOWLEDGED',
    'EXPO_PUBLIC_BIZBIZE_SPARK_PRESENCE','BIZBIZE_PRESENCE_RULES_ACKNOWLEDGED'];
  const previous = keys.map(k => process.env[k]);
  try {
    for (const k of keys) delete process.env[k];
    assert.doesNotThrow(() => config({config:{}}));
    process.env.EXPO_PUBLIC_FIREBASE_VOICE_NOTES = '1';
    assert.throws(() => config({config:{}}), /Spark Notes/);
    process.env.EXPO_PUBLIC_FIREBASE_PRODUCT = 'spark-notes';
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'demo-biz-voice';
    assert.doesNotThrow(() => config({config:{}}));
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'biz-bize-65c02';
    assert.throws(() => config({config:{}}), /backward-compatible voice rules/);
    process.env.BIZBIZE_VOICE_RULES_ACKNOWLEDGED = '1';
    assert.doesNotThrow(() => config({config:{}}));
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS = '1';
    assert.throws(() => config({config:{}}), /backward-compatible voice rules/);
    delete process.env.EXPO_PUBLIC_FIREBASE_VOICE_NOTES;
    delete process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS;
    process.env.EXPO_PUBLIC_BIZBIZE_SPARK_PRESENCE = '1';
    assert.throws(() => config({config:{}}), /backward-compatible private chat status rules/);
    process.env.BIZBIZE_PRESENCE_RULES_ACKNOWLEDGED = '1';
    assert.doesNotThrow(() => config({config:{}}));
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS = '1';
    assert.throws(() => config({config:{}}), /backward-compatible private chat status rules/);

  } finally { keys.forEach((k,i) => { if (previous[i] === undefined) delete process.env[k]; else process.env[k] = previous[i]; }); }
});
