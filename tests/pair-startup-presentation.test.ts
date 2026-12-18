import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { startupRoute, type PairStartup } from '../src/lib/pairStartup';
import { PAIR_RETRY_DELAY_MS, schedulePairRetry } from '../src/lib/pairStartupPresentation';

test('cold launch and the initial loading render use the same bundled Rex/Teddy artwork', () => {
  const config = JSON.parse(readFileSync('app.json', 'utf8'));
  const [, splash] = config.expo.plugins.find((plugin: unknown) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen');
  assert.equal(splash.image, './assets/pair-launch.png');
  assert.equal(splash.imageWidth, 240);
  const artwork = readFileSync(splash.image);
  assert.equal(artwork.toString('ascii', 1, 4), 'PNG');
  assert.equal(artwork.readUInt32BE(16), 720);
  assert.equal(artwork.readUInt32BE(20), 720);
  const component = readFileSync('src/components/PairStartupLoading.tsx', 'utf8');
  assert.match(component, /require\('\.\.\/\.\.\/assets\/pair-launch\.png'\)/);
  assert.match(component, /if \(!unavailable && !slow\) return <StartupIntro checkingPair \/>/);
  for (const route of ['src/app/index.tsx', 'src/app/(main)/_layout.tsx']) {
    const entry = readFileSync(route, 'utf8');
    assert.match(entry, /app\.startup === 'auth-loading'\) return <StartupIntro \/>/);
    assert.doesNotMatch(entry, /ActivityIndicator/);
  }
});

test('slow pairing keeps the retry deadline and cancels it when replaced', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let retries = 0;
  const unmount = schedulePairRetry(() => retries++);
  t.mock.timers.tick(PAIR_RETRY_DELAY_MS - 1);
  assert.equal(retries, 0);
  t.mock.timers.tick(1);
  assert.equal(retries, 1);
  unmount();
  const cancelBeforeReady = schedulePairRetry(() => retries++);
  cancelBeforeReady();
  t.mock.timers.tick(PAIR_RETRY_DELAY_MS);
  assert.equal(retries, 1);
});

test('invitation and chat can replace the animation immediately, with no minimum display time', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const states = [
    { pair: { status: 'pending', pairId: 'pair' } as PairStartup, loadedMemberCount: 1, route: 'pairing' },
    { pair: { status: 'paired', pairId: 'pair' } as PairStartup, loadedMemberCount: 2, route: 'chat' },
  ];
  for (const state of states) {
    let retry = false;
    const unmount = schedulePairRetry(() => { retry = true; });
    assert.equal(startupRoute({ ready: true, preview: false, verified: true, loadedPair: 'pair', ...state }), state.route);
    unmount();
    t.mock.timers.tick(PAIR_RETRY_DELAY_MS);
    assert.equal(retry, false);
  }
});
