import { DurableObject } from 'cloudflare:workers';
import { createPilotAlarm } from './cloudflare-alarm.mjs';
import { makePilotFirebaseIdToken } from './cloudflare-firebase-auth.mjs';
import { makeClientQueue } from './cloudflare-client-queue.mjs';
import { makeExpoPushTransport } from './expo-transport.mjs';
import { RELEASE_PROJECT } from './push-scope.mjs';

const enabled = env => env.BIZ_PUSH_RELEASE_ENABLED === 'true' &&
  env.RELEASE_FIREBASE_PROJECT === RELEASE_PROJECT &&
  Boolean(env.RELEASE_EXPO_PUSH_ACCESS_TOKEN && env.RELEASE_FIREBASE_CLIENT);
const objectId = 'bizbize-chat-push-release-v1';

export class ChatPushRelease extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    if (!enabled(env)) return;
    const transport = makeExpoPushTransport({
      accessToken: env.RELEASE_EXPO_PUSH_ACCESS_TOKEN, onTicket: async () => {},
    });
    const getIdToken = makePilotFirebaseIdToken({
      ...JSON.parse(env.RELEASE_FIREBASE_CLIENT), mode:'release', projectId:RELEASE_PROJECT,
    });
    const handlers = makeClientQueue({
      projectId:RELEASE_PROJECT, allowContentPreview:env.BIZ_PUSH_CONTENT_PREVIEW_ENABLED === 'true', mode:'release', getIdToken, storage:ctx.storage, transport,
    });
    this.job = createPilotAlarm({storage:ctx.storage, enabled:()=>enabled(env), ...handlers});
  }
  async ensureAlarm() { await this.job?.arm(); }
  async alarm() { await this.job?.alarm(); }
}

export default {
  async scheduled(_timer, env) {
    if (!enabled(env)) return;
    const binding = env.CHAT_PUSH_RELEASE;
    await binding.get(binding.idFromName(objectId)).ensureAlarm();
  },
};
