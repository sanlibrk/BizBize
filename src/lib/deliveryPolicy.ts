import type { Message } from '../types';

export const deliveryEnabled = process.env.EXPO_PUBLIC_BIZBIZE_DELIVERY_RECEIPTS === '1';

export type DeliveryStage = 'sent' | 'delivered' | 'read';
export function deliveryStage(message: Message, viewer: string, hasReadReceipt: boolean): DeliveryStage | undefined {
  if (message.author_id !== viewer || message.kind !== 'text' || message.deleted_at ||
      !message.sync?.accepted || message.view_once) return undefined;
  if (hasReadReceipt) return 'read';
  return message.sync.delivered ? 'delivered' : 'sent';
}

export function shouldConfirmDelivery(message: Message, pair: string, partner: string, viewer: string) {
  return message.delivery_v === 1 && message.kind === 'text' && message.couple_id === pair &&
    message.author_id === partner && partner !== viewer && !message.deleted_at && !message.view_once &&
    !message.delivered && message.sync?.accepted === true && message.sync.fresh;
}
