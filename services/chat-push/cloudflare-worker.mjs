import { DurableObject } from 'cloudflare:workers';
import { createPilotAlarm, isPilotProject } from './cloudflare-alarm.mjs';
import { makePilotAccessToken } from './cloudflare-oauth.mjs';
import { makeCloudflareFirestore } from './cloudflare-firestore.mjs';
import { makeChatPushSender } from './sender.mjs';
import { makeExpoPushTransport } from './expo-transport.mjs';

const ID = 'bizbize-chat-push-pilot-v1';

export class ChatPushPilot extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const enabled = () => env.BIZ_PUSH_PILOT_ENABLED === 'true' &&
      isPilotProject(env.PILOT_FIREBASE_PROJECT) &&
      Boolean(env.PILOT_GOOGLE_CREDENTIALS && env.PILOT_EXPO_PUSH_ACCESS_TOKEN);
    if (!enabled()) return;
    const getAccessToken = makePilotAccessToken({credentials: JSON.parse(env.PILOT_GOOGLE_CREDENTIALS),
      projectId: env.PILOT_FIREBASE_PROJECT});
    const {readPage, store} = makeCloudflareFirestore({ projectId: env.PILOT_FIREBASE_PROJECT, getAccessToken });
    const transport = makeExpoPushTransport({
      accessToken: env.PILOT_EXPO_PUSH_ACCESS_TOKEN,
      // Provider tickets are not proof of handset delivery. Never log token or ticket body.
      onTicket: async ({state}) => { if (state === 'device-not-registered') console.warn('pilot_invalid_device'); },
    });
    this.pilot = createPilotAlarm({storage: ctx.storage, enabled, readPage, send: makeChatPushSender({store, transport}),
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
