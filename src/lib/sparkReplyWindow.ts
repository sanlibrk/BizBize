import {doc,endBefore,getDocFromServer,getDocsFromServer,limit,limitToLast,orderBy,query,startAfter,type CollectionReference} from 'firebase/firestore';
import { validChatReplyId } from './chatReply';
import { confirmedMessage } from './sparkChatSnapshot';
import type { Message } from '../types';

const CONTEXT = 16;
/** One exact match then at most 32 surrounding rows, never a full chat scan. */
export async function readSparkReplyWindow(messages: CollectionReference, pairId: string, id: string): Promise<Message[]> {
  if (!validChatReplyId(id) || messages.path !== 'sparkPairs/'+pairId+'/messages') return [];
  const target = await getDocFromServer(doc(messages,id));
  if (!target.exists()) return [];
  const anchor = confirmedMessage(target);
  if (anchor.couple_id !== pairId || anchor.view_once || !Number.isFinite(Date.parse(anchor.created_at))) return [];
  const [older,newer] = await Promise.all([
    getDocsFromServer(query(messages,orderBy('created_at'),endBefore(target),limitToLast(CONTEXT))),
    getDocsFromServer(query(messages,orderBy('created_at'),startAfter(target),limit(CONTEXT))),
  ]);
  return [...older.docs.map(confirmedMessage),anchor,...newer.docs.map(confirmedMessage)]
    .filter(message=>message.couple_id===pairId && !message.view_once);
}
