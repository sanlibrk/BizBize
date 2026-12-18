import assert from 'node:assert/strict';
import test from 'node:test';
import { startupRoute, type PairStartup } from '../src/lib/pairStartup';
import { PAIR_INTRO_DELAY_MS, PAIR_RETRY_DELAY_MS, startPairPresentationClock, type PairStartupPresentation } from '../src/lib/pairStartupPresentation';

test('a fast startup unmounts the check before any intro appears', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const phases: PairStartupPresentation[] = [];
  const unmount = startPairPresentationClock(phase => phases.push(phase));
  t.mock.timers.tick(PAIR_INTRO_DELAY_MS - 1);
  assert.deepEqual(phases, []);
  unmount();
  t.mock.timers.tick(PAIR_RETRY_DELAY_MS);
  assert.deepEqual(phases, []);
});

test('a slow check shows the intro and still reaches the existing retry deadline', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const phases: PairStartupPresentation[] = [];
  const unmount = startPairPresentationClock(phase => phases.push(phase));
  t.mock.timers.tick(PAIR_INTRO_DELAY_MS);
  assert.deepEqual(phases, ['intro']);
  t.mock.timers.tick(PAIR_RETRY_DELAY_MS - PAIR_INTRO_DELAY_MS - 1);
  assert.deepEqual(phases, ['intro']);
  t.mock.timers.tick(1);
  assert.deepEqual(phases, ['intro', 'retry']);
  unmount();
});

test('when the intro is already visible both invitation and chat routes can replace it immediately', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const states = [
    { pair: { status: 'pending', pairId: 'pair' } as PairStartup, loadedMemberCount: 1, route: 'pairing' },
    { pair: { status: 'paired', pairId: 'pair' } as PairStartup, loadedMemberCount: 2, route: 'chat' },
  ];
  for (const state of states) {
    const phases: PairStartupPresentation[] = [];
    const unmount = startPairPresentationClock(phase => phases.push(phase));
    t.mock.timers.tick(PAIR_INTRO_DELAY_MS);
    assert.deepEqual(phases, ['intro']);
    assert.equal(startupRoute({ ready: true, preview: false, verified: true, loadedPair: 'pair', ...state }), state.route);
    unmount();
    t.mock.timers.tick(PAIR_RETRY_DELAY_MS);
    assert.deepEqual(phases, ['intro']);
  }
});
