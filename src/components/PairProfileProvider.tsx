import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, updateDoc, type Unsubscribe } from 'firebase/firestore';
import { backendMode, isSparkNotes, services } from '../lib/firebase';
import type { Member } from '../types';

export type AvatarChoice = { kind: 'default' | 'Rex' | 'Teddy' } | { kind: 'photo'; jpeg: string };
type ProfileScope = { enabled: boolean; values: Record<string, AvatarChoice>; save(choice: AvatarChoice): Promise<void> };
const ProfileContext = createContext<ProfileScope>({ enabled: false, values: {}, save: async () => { throw new Error('Profil kaydedilemedi.'); } });
export const usePairProfiles = () => useContext(ProfileContext);
export function PairProfileProvider({ uid, pairId, members, preview, verified, children }: React.PropsWithChildren<{
  uid: string; pairId?: string; members: readonly Member[]; preview: boolean; verified?: boolean;
}>) {
  const peer = members.length === 2 && members.find(m => m.user_id === uid && m.couple_id === pairId)
    ? members.find(m => m.user_id !== uid && m.couple_id === pairId)?.user_id : undefined;
  const enabled = !!(isSparkNotes && pairId && peer && !preview && verified
    && (backendMode === 'emulator' || process.env.EXPO_PUBLIC_BIZBIZE_PAIR_PROFILE === '1'));
  const scope = enabled ? JSON.stringify([uid, pairId, peer]) : '';
  // Store each response with its scope, so a stale account/pair can never paint another pair's photo.
  const [snapshot, setSnapshot] = useState<{ scope: string; values: Record<string, AvatarChoice> }>();
  useEffect(() => {
    if (!scope || !peer) return;
    let current = true;
    const stops: Unsubscribe[] = [uid, peer].map(id => onSnapshot(doc(services().firestore, 'sparkUsers', id), { includeMetadataChanges: true }, snap => {
      if (!current || snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      const data = snap.data();
      const value: AvatarChoice = data?.pair_id === pairId ? data?.avatar ?? { kind: 'default' } : { kind: 'default' };
      setSnapshot(prev => ({ scope, values: { ...(prev?.scope === scope ? prev.values : {}), [id]: value } }));
    }, () => {
      if (current) setSnapshot(prev => ({ scope, values: { ...(prev?.scope === scope ? prev.values : {}), [id]: { kind: 'default' } } }));
    }));
    return () => { current = false; stops.forEach(stop => stop()); };
  }, [scope, peer, uid, pairId]);
  return <ProfileContext.Provider value={{ enabled, values: snapshot?.scope === scope ? snapshot.values : {}, save: async avatar => {
    if (!enabled || services().auth.currentUser?.uid !== uid) throw new Error('Profil kaydedilemedi.');
    await updateDoc(doc(services().firestore, 'sparkUsers', uid), { pair_id: pairId, avatar, avatar_updated_at: serverTimestamp() });
  } }}>{children}</ProfileContext.Provider>;
}
