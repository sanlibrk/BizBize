import { recoverPendingInvite, type PairInvite } from './invites';

export type PairStartup = { status: 'checking' | 'unavailable' | 'unpaired' } | { status: 'paired'; pairId: string } | { status: 'pending'; pairId: string; invite?: PairInvite };
export type StartupRoute = 'auth-loading' | 'sign-in' | 'verify-email' | 'pair-loading' | 'pairing' | 'chat';

export function checkPairDocument(uid: string, pairId: string, pair: { status?: unknown; members?: unknown; expiresAtMillis?: unknown } | undefined, canBePending: boolean): PairStartup {
  const members = pair?.members;
  if (!Array.isArray(members) || !members.includes(uid)) return { status: 'unavailable' };
  if (pair?.status === 'active' && members.length === 2 && members.every(x => typeof x === 'string' && x.length > 0) && new Set(members).size === 2) {
    return { status: 'paired', pairId };
  }
  if (pair?.status === 'closed') return { status: 'unpaired' };
  if (canBePending && pair?.status === 'pending' && members.length === 1) {
    const invite = recoverPendingInvite(uid, pairId, pair);
    return invite ? { status: 'pending', pairId, invite } : { status: 'pending', pairId };
  }
  return { status: 'unavailable' };
}

export function startupRoute(input: { ready: boolean; preview: boolean; verified: boolean | undefined; pair: PairStartup; loadedPair?: string; loadedMemberCount: number }): StartupRoute {
  if (!input.ready) return 'auth-loading';
  if (input.preview) return 'chat';
  if (input.verified === undefined) return 'sign-in';
  if (!input.verified) return 'verify-email';
  if (input.pair.status === 'paired') {
    return input.loadedPair === input.pair.pairId && input.loadedMemberCount === 2 ? 'chat' : 'pair-loading';
  }
  if (input.pair.status === 'pending') {
    return input.loadedPair === input.pair.pairId && input.loadedMemberCount === 1 ? 'pairing' : 'pair-loading';
  }
  return input.pair.status === 'unpaired' && !input.loadedPair && input.loadedMemberCount === 0 ? 'pairing' : 'pair-loading';
}
