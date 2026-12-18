export const PAIR_INTRO_DELAY_MS = 450;
export const PAIR_RETRY_DELAY_MS = 8_000;

export type PairStartupPresentation = 'quiet' | 'intro' | 'retry';

// This clock is strictly presentational. It never starts a request or changes a route.
export function startPairPresentationClock(show: (phase: PairStartupPresentation) => void) {
  const intro = setTimeout(() => show('intro'), PAIR_INTRO_DELAY_MS);
  const retry = setTimeout(() => show('retry'), PAIR_RETRY_DELAY_MS);
  return () => {
    clearTimeout(intro);
    clearTimeout(retry);
  };
}
