import { DurableObject } from 'cloudflare:workers';
import { createPilotAlarm, isPilotProject } from './cloudflare-alarm.mjs';
import { makePilotAccessToken } from './cloudflare-oauth.mjs';
import { makePilotFirebaseIdToken } from './cloudflare-firebase-auth.mjs';
import { makeClientQueue } from './cloudflare-client-queue.mjs';
import { makeCloudflareFirestore } from './cloudflare-firestore.mjs';
import { makeChatPushSender } from './sender.mjs';
import { makeExpoPushTransport } from './expo-transport.mjs';

const ID = 'bizbize-chat-push-pilot-v1';

export class ChatPushPilot extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const useClientQueue = env.PILOT_USE_FIREBASE_CLIENT === 'true';
    const enabled = () => env.BIZ_PUSH_PILOT_ENABLED === 'true' &&
      isPilotProject(env.PILOT_FIREBASE_PROJECT) &&
      Boolean(env.PILOT_EXPO_PUSH_ACCESS_TOKEN && (useClientQueue ? env.PILOT_FIREBASE_CLIENT : env.PILOT_GOOGLE_CREDENTIALS));
    if (!enabled()) return;
    const transport = makeExpoPushTransport({
      accessToken: env.PILOT_EXPO_PUSH_ACCESS_TOKEN,
      // Provider tickets are not proof of handset delivery. Never log token or ticket body.
      onTicket: async ({state}) => { if (state === 'device-not-registered') console.warn('pilot_invalid_device'); },
    });
    let handlers;
    if (useClientQueue) {
      const opts = JSON.parse(env.PILOT_FIREBASE_CLIENT);
      const getIdToken = makePilotFirebaseIdToken({ ...opts, projectId: env.PILOT_FIREBASE_PROJECT });
      handlers = makeClientQueue({ projectId: env.PILOT_FIREBASE_PROJECT, getIdToken, storage: ctx.storage, transport });
    } else {
      const getAccessToken = makePilotAccessToken({credentials: JSON.parse(env.PILOT_GOOGLE_CREDENTIALS),
        projectId: env.PILOT_FIREBASE_PROJECT});
      const {readPage, store} = makeCloudflareFirestore({ projectId: env.PILOT_FIREBASE_PROJECT, getAccessToken });
      handlers = { readPage, send: makeChatPushSender({store, transport}) };
    }
    this.pilot = createPilotAlarm({storage: ctx.storage, enabled, ...handlers,
      onResult: ({candidate, accepted, unconfirmed}) => {
        if (candidate) console.info('pilot_tick', {candidate, accepted, unconfirmed});
      },
    });
  }
  async ensureAlarm() { await this.pilot?.arm(); }
  async alarm() { await this.pilot?.alarm(); }
}

export default {
  // There is no public route, endpoint, dashboard or external request handler.
  async scheduled(_timer, env) {
    if (env.BIZ_PUSH_PILOT_ENABLED !== 'true' || !isPilotProject(env.PILOT_FIREBASE_PROJECT)) return;
    await env.CHAT_PUSH_PILOT.get(env.CHAT_PUSH_PILOT.idFromName(ID)).ensureAlarm();
  },
};
