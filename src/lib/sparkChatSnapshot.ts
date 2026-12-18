import type { QueryDocumentSnapshot } from 'firebase/firestore';
import type { Message } from '../types';

/** The document path is authoritative; legacy records may omit the embedded id. */
export function confirmedMessage(d: Pick<QueryDocumentSnapshot, 'id' | 'data' | 'metadata'>): Message {
  const message = d.data() as Message;
  const accepted = !d.metadata.hasPendingWrites;
  return {
    ...message,
    id: d.id,
    sync: { accepted, fresh: accepted && !d.metadata.fromCache, delivered: accepted && message.delivered === true },
  };
}
