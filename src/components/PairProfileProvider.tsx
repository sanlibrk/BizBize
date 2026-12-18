import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, updateDoc, type Unsubscribe } from 'firebase/firestore';
import { backendMode, isSparkNotes, services } from '../lib/firebase';
import type { Member } from '../types';

export type AvatarChoice = { kind: 'default' | 'Rex' | 'Teddy' } | { kind: 'photo'; jpeg: string };
type ProfileScope = { enabled: boolean; values: Record<string, AvatarChoice>; names: Record<string, string>; save(choice: AvatarChoice): Promise<void>; saveName(name: string): Promise<void> };
export function cleanProfileName(name: unknown): string {
  return typeof name === 'string' ? name.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu, '').trim().slice(0, 40).trim() : '';
}
const ProfileContext = createContext<ProfileScope>({ enabled: false, values: {}, names: {}, saveName: async () => { throw new Error('Profil kaydedilemedi.'); }, save: async () => { throw new Error('Profil kaydedilemedi.'); } });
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
  const [snapshot, setSnapshot] = useState<{ scope: string; values: Record<string, AvatarChoice>; names: Record<string, string> }>();
  useEffect(() => {
    if (!scope || !peer) return;
    let current = true;
    const put = (id: string, value: AvatarChoice, name: string) => setSnapshot(prev => ({
      scope, values: { ...(prev?.scope === scope ? prev.values : {}), [id]: value },
      names: { ...(prev?.scope === scope ? prev.names : {}), [id]: name },
    }));
    const stops: Unsubscribe[] = [uid, peer].map(id => onSnapshot(doc(services().firestore, 'sparkUsers', id), { includeMetadataChanges: true }, snap => {
      if (!current || snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      const data = snap.data();
      const value: AvatarChoice = data?.pair_id === pairId ? data?.avatar ?? { kind: 'default' } : { kind: 'default' };
      put(id, value, data?.pair_id === pairId ? cleanProfileName(data?.display_name) : '');
    }, () => {
      if (current) put(id, { kind: 'default' }, '');
    }));
    return () => { current = false; stops.forEach(stop => stop()); };
  }, [scope, peer, uid, pairId]);
  return <ProfileContext.Provider value={{ enabled, values: snapshot?.scope === scope ? snapshot.values : {},
    names: snapshot?.scope === scope ? snapshot.names : {},
    saveName: async name => {
      if (!enabled || services().auth.currentUser?.uid !== uid) throw new Error('Profil kaydedilemedi.');
      await updateDoc(doc(services().firestore, 'sparkUsers', uid), { display_name: cleanProfileName(name), display_name_updated_at: serverTimestamp() });
    }, save: async avatar => {
    if (!enabled || services().auth.currentUser?.uid !== uid) throw new Error('Profil kaydedilemedi.');
    await updateDoc(doc(services().firestore, 'sparkUsers', uid), { pair_id: pairId, avatar, avatar_updated_at: serverTimestamp() });
  } }}>{children}</ProfileContext.Provider>;
}
