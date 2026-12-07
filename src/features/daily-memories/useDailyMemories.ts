import { useState } from 'react';
import { randomUUID } from 'expo-crypto';
import type { DailyMemory, DailyMemoryActions, DailyMemoryInput } from '../../lib/dailyMemoryTypes';

/** Keep demo records outside the authenticated store; never fall back to local writes for live accounts. */
export function useDailyMemories(userId: string, preview: boolean, cloud: Partial<DailyMemoryActions>) {
  const [sample, setSample] = useState<DailyMemory[]>([]);
  if (!preview) return {
    entries: cloud.dailyMemories ?? [],
    add: cloud.addDailyMemory,
    update: cloud.updateDailyMemory,
    remove: cloud.deleteDailyMemory,
  };
  return {
    entries: sample,
    add: async (input: DailyMemoryInput) => {
      const now = new Date().toISOString();
      const id = randomUUID();
      setSample(previous => [{ ...input, id, author_id: userId, created_at: now, updated_at: now }, ...previous]);
    },
    update: async (id: string, input: DailyMemoryInput) => {
      const now = new Date().toISOString();
      setSample(previous => previous.map(entry => entry.id === id ? { ...entry, ...input, updated_at: now } : entry));
    },
    remove: async (id: string) => setSample(previous => previous.filter(entry => entry.id !== id)),
  };
}
