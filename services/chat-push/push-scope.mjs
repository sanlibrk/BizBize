import {isPilotProject} from './cloudflare-alarm.mjs';

export const RELEASE_PROJECT = 'biz-bize-65c02';
export function pushScope(projectId, mode = 'pilot') {
  if (mode === 'pilot' && isPilotProject(projectId)) return Object.freeze({
    queue: 'pushPilotQueue', dispatch: 'pushPilotDispatch',
    relayNames: ['push-relay', 'push-relay-v2'],
  });
  if (mode === 'release' && projectId === RELEASE_PROJECT) return Object.freeze({
    queue: 'pushReleaseQueue', dispatch: 'pushReleaseDispatch', relayNames: ['push-release-relay'],
  });
  throw new TypeError('Invalid notification deployment scope');
}
