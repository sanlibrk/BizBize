export const PAIR_RETRY_DELAY_MS = 8_000;

// The artwork is immediate. This timer only offers retry; it never controls navigation.
export function schedulePairRetry(show: () => void) {
  const retry = setTimeout(show, PAIR_RETRY_DELAY_MS);
  return () => clearTimeout(retry);
}
