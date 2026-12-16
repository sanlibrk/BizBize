// Optional Firestore Admin adapter; inject a trusted Admin Firestore instance.
import { createHash } from 'node:crypto';

const STATE = 'sparkPushInternal/reservations';
const MAX_DAY_ACCEPTS = 250;
const SAFE_PAIR = /^[A-F0-9]{12}$/;
const SAFE_MESSAGE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const identity = s => typeof s === 'string' && s.length > 0 && s.length <= 128 && !s.includes('/');
const timestamp = s => s?.toMillis?.();
const revisionOf = snapshots => createHash('sha256').update(JSON.stringify(
  snapshots.map(s => [s.ref.path, s.exists ? s.updateTime?.seconds : null, s.exists ? s.updateTime?.nanoseconds : null])
)).digest('hex');

function sameEvent(pairId, messageId) {
  return typeof pairId === 'string' && typeof messageId === 'string' && SAFE_PAIR.test(pairId) && SAFE_MESSAGE.test(messageId);
}

export function makeFirestoreChatPushStore(db, auth) {
  if (typeof auth?.getUsers !== 'function') throw new TypeError('Admin Auth verification is required');
  const activeUsers = async (...uids) => {
    if (uids.length !== 2 || !uids.every(identity)) return new Set();
    const result = await auth.getUsers(uids.map(uid => ({ uid })));
    return new Set(result.users.filter(user => user.disabled === false && user.emailVerified === true).map(user => user.uid));
  };
  const readEvent = async (tx, {pairId, messageId}) => {
    if (!sameEvent(pairId, messageId)) return null;
    const pairRef = db.doc('sparkPairs/' + pairId);
    const [pairSnap, messageSnap] = await tx.getAll(pairRef, pairRef.collection('messages').doc(messageId));
    if (!pairSnap.exists || !messageSnap.exists) return null;
    const pair = pairSnap.data(), message = messageSnap.data();
    if (pair?.status !== 'active' || !Array.isArray(pair.members) || pair.members.length !== 2 ||
        !pair.members.every(identity) || pair.members[0] === pair.members[1] ||
        !pair.members.includes(message?.author_id) || message.deleted_at !== undefined) return null;

    const author = message.author_id;
    const partner = pair.members.find(uid => uid !== author);
    const [authorSnap, partnerSnap, outboundBlock, inboundBlock, deviceSnap] = await tx.getAll(
      db.doc('sparkUsers/' + author), db.doc('sparkUsers/' + partner),
      db.doc('sparkBlocks/' + author + '/accounts/' + partner),
      db.doc('sparkBlocks/' + partner + '/accounts/' + author),
      db.doc('sparkPushDevices/' + partner),
    );
    const device = deviceSnap.data();
    // A reinstall/account switch can temporarily leave the same Expo token on two profiles.
    // A shared endpoint cannot establish who sees an alert; suppress rather than guess.
    const sameToken = device?.pair_id === pairId && typeof device.token === 'string'
      ? (await tx.get(db.collection('sparkPushDevices').where('token', '==', device.token).limit(2))).docs
      : [];
    const uniqueEndpoint = sameToken.length === 1 && sameToken[0].ref.path === deviceSnap.ref.path;
    return {
      message: { id: message.id, coupleId: message.couple_id, kind: message.kind,
        authorId: author, committedAtMs: timestamp(messageSnap.createTime) },
      pair: { id: pairId, members: pair.members, status: pair.status },
      senderAccount: { id: author, enabled: authorSnap.exists, pairId: authorSnap.data()?.pair_id },
      recipientAccount: { id: partner, enabled: partnerSnap.exists, pairId: partnerSnap.data()?.pair_id },
      blocked: outboundBlock.exists || inboundBlock.exists,
      device: uniqueEndpoint ? {
        owner: device.owner, platform: device.platform, optIn: device.optIn,
        sessionActive: device.sessionActive, optedInAtMs: timestamp(device.optedInAt),
        expiresAtMs: timestamp(device.expiresAt), token: device.token, language: device.language, soundPreference: device.soundPreference,
      } : undefined,
      revision: revisionOf([pairSnap, messageSnap, authorSnap, partnerSnap, outboundBlock, inboundBlock, deviceSnap, ...sameToken]),
    };
  };

  return {
    readCanonical: async input => {
      const result = await db.runTransaction(tx => readEvent(tx, input), { readOnly: true });
      if (!result) return null;
      const { senderAccount, recipientAccount } = result;
      const enabled = await activeUsers(senderAccount.id, recipientAccount.id);
      senderAccount.enabled &&= enabled.has(senderAccount.id);
      recipientAccount.enabled &&= enabled.has(recipientAccount.id);
      return result;
    },
    reserveIfEligible: async args => {
      const enabled = await activeUsers(args.senderId, args.recipientId);
      if (!enabled.has(args.senderId) || !enabled.has(args.recipientId)) return false;
      return db.runTransaction(async tx => {
        const stateRef = db.doc(STATE);
        const event = await readEvent(tx, args);
        if (!event || event.revision !== args.revision || event.blocked !== false ||
            event.senderAccount.id !== args.senderId || event.recipientAccount.id !== args.recipientId ||
            !event.senderAccount.enabled || !event.recipientAccount.enabled ||
            event.senderAccount.pairId !== args.pairId || event.recipientAccount.pairId !== args.pairId ||
            !event.device?.sessionActive || !event.device?.optIn ||
            event.device.expiresAtMs <= args.now || args.expiresAt <= args.now) return false;

        const snapshot = await tx.get(stateRef);
        const state = snapshot.data() ?? { day: '', dayTotal: 0, recent: [] };
        if (!Array.isArray(state.recent) || state.recent.length > 45 || !Number.isSafeInteger(state.dayTotal) ||
            state.dayTotal < 0 || typeof state.day !== 'string' ||
            state.recent.some(x => !Number.isSafeInteger(x?.at) || typeof x?.key !== 'string' || typeof x?.recipient !== 'string')) return false;
        const day = new Date(args.now).toISOString().slice(0,10);
        if (state.day > day) return false;
        const dayTotal = state.day === day ? state.dayTotal : 0;
        if (dayTotal >= MAX_DAY_ACCEPTS) return false;

        const recent = state.recent.filter(x => x.at >= args.now - 120_000);
        if (recent.some(x => x.key === args.eventKey ||
            (x.recipient === args.quietKey && x.at > args.now - Math.max(15_000, args.minIntervalMs))) ||
            recent.filter(x => x.at > args.now - 60_000).length >= Math.min(10, args.limitPerMinute)) return false;
        tx.set(stateRef, { day, dayTotal: dayTotal + 1, recent: [
          ...recent, { key: args.eventKey, recipient: args.quietKey, at: args.now },
        ] });
        return true;
      });
    },
  };
}
