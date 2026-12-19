// Trusted invocation only; no HTTP or client route for cleanup.
export const MAINTENANCE_PAGE_SIZE = 4;
const pairPattern = /^[A-F0-9]{12}$/;
const idPattern = /^[A-Za-z0-9_-]{1,100}$/;
export function payloadCandidate(path) {
  const parts = typeof path === 'string' ? path.split('/') : [];
  if (parts.length !== 4 || parts[0] !== 'sparkPairs' || parts[2] !== 'viewOncePayloads' ||
      !pairPattern.test(parts[1]) || !idPattern.test(parts[3])) throw new TypeError('Invalid cleanup path');
  return { pairId: parts[1], messageId: parts[3] };
}

export function makeViewOnceExpiryJob({ listExpiredPaths, service, now = Date.now }) {
  return async function runExpiryPage() {
    const cutoff = now();
    if (!Number.isSafeInteger(cutoff) || cutoff <= 0) throw new TypeError('Invalid cleanup time');
    const paths = await listExpiredPaths({ cutoff, limit: MAINTENANCE_PAGE_SIZE });
    if (!Array.isArray(paths) || paths.length > MAINTENANCE_PAGE_SIZE || new Set(paths).size !== paths.length)
      throw new TypeError('Unexpected cleanup page');
    // Validate all paths before any transaction. Each transaction rechecks expiry
    // and live pair status. A rejected page is retried by the trusted caller.
    const removed = await service.sweepExpired(paths.map(payloadCandidate));
    return { scanned: paths.length, removed };
  };
}
