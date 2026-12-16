import { doc, onSnapshot, runTransaction } from 'firebase/firestore';
import { firebase } from './firebase';
import { presenceAvailable } from './presence';
import { RECEIPTS_OFF, type Receipt } from './receiptPolicy';
import { validChatReplyId } from './chatReply';

function ref(pairId: string, uid: string) {
  if (!firebase || !presenceAvailable) throw new Error('Sohbet gizlilik ayarı doğrulanamadı.');
  return doc(firebase.firestore, 'sparkPairs', pairId, 'receipts', uid);
}
export function watchReceipt(pairId: string, uid: string, receive: (value: Receipt | undefined) => void) {
  return onSnapshot(ref(pairId, uid), { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) { receive(undefined); return; }
    const data = snapshot.data();
    receive(data?.enabled === true ? {
      enabled: true,
      messageId: validChatReplyId(data.message_id) ? data.message_id : null,
      createdAt: typeof data.created_at === 'string' ? data.created_at : null,
    } : RECEIPTS_OFF);
  }, () => receive(undefined));
}
export async function setReceiptPref(pairId: string, uid: string, enabled: boolean) {
  const receipt = ref(pairId, uid);
  await runTransaction(receipt.firestore, async tx => {
    const current = (await tx.get(receipt)).data();
    if ((current?.enabled === true) === enabled) return;
    tx.set(receipt, { enabled, message_id: null, created_at: null });
  });
}
export async function confirmVisibleReceipt(pairId: string, uid: string,
  messageId: string, createdAt: string, stillVisible: () => boolean) {
  if (!stillVisible() || !validChatReplyId(messageId)) return;
  const receipt = ref(pairId, uid);
  await runTransaction(receipt.firestore, async tx => {
    const current = (await tx.get(receipt)).data();
    if (!stillVisible() || current?.enabled !== true || current.message_id === messageId ||
        (typeof current.created_at === 'string' && current.created_at > createdAt)) return;
    tx.update(receipt, { message_id: messageId, created_at: createdAt });
  }, { maxAttempts: 2 });
}
