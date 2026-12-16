import type { PrivatePhotoRecord } from './privatePhoto';
export interface DailyMemoryInput {
  /** Civil day in YYYY-MM-DD format, not a UTC timestamp. */
  day: string;
  body: string;
  expectedPairId?: string;
  photoEdit?: import("./privatePhoto").PrivatePhoto | null;
  voiceEdit?: { bytes: Uint8Array; seconds: number } | null;
}

export interface DailyMemory extends Pick<DailyMemoryInput, "day" | "body">, PrivatePhotoRecord {
  id: string;
  voice_bytes?: import('firebase/firestore').Bytes;
  voice_seconds?: number;
  author_id: string;
  source_task_id?: string;
  created_at: string;
  updated_at: string;
}

export interface DailyMemoryActions {
  dailyMemories: DailyMemory[];
  addDailyMemory(input: DailyMemoryInput): Promise<void>;
  updateDailyMemory(id: string, input: DailyMemoryInput): Promise<void>;
  deleteDailyMemory(id: string): Promise<void>;
}
