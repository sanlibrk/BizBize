import type { TaskResolution, TaskScope } from '../firebase/functions/src/task-policy';

export type Coordinate = { latitude: number; longitude: number };
export type Memory = Coordinate & {
  id: string; couple_id: string; author_id: string; note: string; place: string;
  happened_on: string; photo_path: string; photo_url?: string; created_at: string;
};
export type Message = import("./lib/privatePhoto").PrivatePhotoRecord & {
  // sync is local-only metadata, never written to Firestore.
  sync?: { accepted: boolean; fresh: boolean; delivered: boolean };
  delivery_v?: 1;
  delivered?: true;
  sticker_id?: string;
  photo_sticker?: true;
  server_created_at?: import("firebase/firestore").Timestamp;
  push_queued_at?: import("firebase/firestore").Timestamp;
  edited_at?: import("firebase/firestore").Timestamp;
  deleted_at?: import("firebase/firestore").Timestamp;
  view_once?: true;
  view_once_opened_at?: string;
  view_once_expires_at?: string;
  view_once_expired?: true;
  id: string; couple_id: string; author_id: string; kind: 'text' | 'task';
  body: string; completed_at: string | null; memory_id: string | null; created_at: string;
  reply_to?: string;
  voice_bytes?: import("firebase/firestore").Bytes;
  voice_seconds?: number;
  task_scope?: TaskScope; task_resolution?: TaskResolution; task_approvals?: string[];
};
export type LiveLocation = Coordinate & {
  user_id: string; couple_id: string; accuracy: number | null;
  captured_at: string; updated_at: string; sharing: boolean; version?: string;
};
export type Member = { user_id: string; couple_id: string; slot: number };
export type SharedData = { members: Member[]; memories: Memory[]; messages: Message[]; locations: LiveLocation[] };
export type MemoryDraft = Coordinate & {
  note: string; place: string; happened_on: string; uri: string; base64?: string; mimeType?: string;
};
export const EMPTY_DATA: SharedData = { members: [], memories: [], messages: [], locations: [] };
