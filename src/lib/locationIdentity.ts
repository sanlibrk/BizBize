import type { AvatarChoice } from '../components/PairProfileProvider';
import type { Member } from '../types';
import { chatDisplayName } from './chatDisplayName';
import { pairAvatar } from './pairAvatars';

type Profiles = { names: Record<string, string>; values: Record<string, AvatarChoice>; nickname?: string };

/** A point can only use a profile from its current pair. Nicknames never leave the local view. */
export function identifyLocation(uid: string | undefined, pairId: string | undefined, members: readonly Member[] | undefined,
  viewer: string, profiles: Profiles, fallback: string, preview: boolean) {
  const peer = members?.find(m => m.couple_id === pairId && m.user_id === uid);
  const scoped = !!peer && !!members?.some(m => m.couple_id === pairId && m.user_id === viewer) && !preview;
  const choice = scoped ? profiles.values[peer.user_id] : undefined;
  const mascot = choice?.kind === 'Rex' || choice?.kind === 'Teddy' ? choice.kind : peer && pairAvatar(peer);
  const jpeg = choice?.kind === 'photo' && choice.jpeg.length <= 53336 && /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(choice.jpeg)
    ? 'data:image/jpeg;base64,' + choice.jpeg : undefined;
  const label = scoped ? chatDisplayName(uid === viewer ? undefined : profiles.nickname, profiles.names[peer.user_id], fallback) : fallback;
  return { label, mascot, jpeg };
}
