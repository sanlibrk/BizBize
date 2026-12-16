import { notificationSoundFields } from './notification-tones.mjs';
// Server-only delivery core. There is intentionally no HTTP/public handler.
import { createHash } from 'node:crypto';

const MAX_AGE_MS = 90_000;
const MIN_INTERVAL_MS = 15_000;
const LIMIT_PER_MINUTE = 10;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PAIR_ID = /^[A-F0-9]{12}$/;
const TOKEN = /^(?:ExponentPushToken|ExpoPushToken)\[[a-zA-Z0-9_-]{10,200}\]$/;
const LABELS = Object.freeze({tr: 'Yeni mesajın var.', en: 'You have a new message.', de: 'Du hast eine neue Nachricht.'});

function uniqueId(...parts) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

function validUid(uid) {
  return typeof uid === 'string' && uid.length > 0 && uid.length <= 128 && !uid.includes('/');
}

/**
 * Only a trusted producer that observes committed server document creates may call this.
 * There is no client-facing endpoint. A store adapter must derive fields from canonical
 * records and use a guarded transaction (not a client event/payload) in reserveIfEligible.
 * The adapter contract and required Firestore/index/provisioning work are in the runbook.
 */
export function makeChatPushSender({ store, transport, clock = Date.now }) {
  if (typeof store?.readCanonical !== 'function' || typeof store?.reserveIfEligible !== 'function' || typeof transport?.send !== 'function') {
    throw new TypeError('Trusted store and transport are required');
  }
  return async ({ pairId, messageId }) => {
    if (typeof pairId !== 'string' || typeof messageId !== 'string' || !PAIR_ID.test(pairId) || !UUID_V4.test(messageId)) return 'skipped';
    const now = clock();
    const data = await store.readCanonical({ pairId, messageId });
    if (data === null || !data) return 'skipped';
    const { message, pair, recipientAccount, senderAccount, device, blocked, revision } = data;
    if (!message || message.id !== messageId || message.coupleId !== pairId || message.kind !== 'text' || message.deleted === true ||
        !Number.isSafeInteger(message.committedAtMs) || message.committedAtMs > now ||
        now - message.committedAtMs >= MAX_AGE_MS ||
        pair?.id !== pairId || pair.status !== 'active' ||
        !Array.isArray(pair.members) || pair.members.length !== 2 ||
        !pair.members.every(validUid) || pair.members[0] === pair.members[1] ||
        !pair.members.includes(message.authorId) || blocked !== false || revision == null) return 'skipped';
    const recipientId = pair.members.find(uid => uid !== message.authorId);
    if (senderAccount?.id !== message.authorId || senderAccount.enabled !== true || senderAccount.pairId !== pairId ||
        recipientAccount?.id !== recipientId || recipientAccount.enabled !== true || recipientAccount.pairId !== pairId ||
        device?.owner !== recipientId || device.platform !== 'ios' || device.optIn !== true ||
        device.sessionActive !== true || !Number.isSafeInteger(device.optedInAtMs) ||
        device.optedInAtMs > message.committedAtMs || !Number.isSafeInteger(device.expiresAtMs) ||
        device.expiresAtMs <= now || typeof device.token !== 'string' || !TOKEN.test(device.token)) return 'skipped';

    const reservation = await store.reserveIfEligible({
      pairId, messageId, revision, senderId: message.authorId, recipientId,
      eventKey: uniqueId(pairId, messageId, recipientId),
      quietKey: uniqueId(recipientId), now,
      expiresAt: message.committedAtMs + MAX_AGE_MS,
      minIntervalMs: MIN_INTERVAL_MS, limitPerMinute: LIMIT_PER_MINUTE,
    });
    // Return only a status; token, identifiers, and transport exception are never exposed here.
    if (reservation !== true) return 'skipped';
    try {
      await transport.send({
        to: device.token, title: 'BizBize Hasbihal',
        body: Object.hasOwn(LABELS, device.language) ? LABELS[device.language] : LABELS.tr,
        ...notificationSoundFields(device.soundPreference),
        data: { type: 'chat-message' },
        expiration: Math.floor((message.committedAtMs + MAX_AGE_MS) / 1_000),
      });
      return 'accepted-by-transport';
    } catch {
      // Avoid blind replay after an ambiguous timeout. The chat remains authoritative.
      return 'transport-unconfirmed';
    }
  };
}
