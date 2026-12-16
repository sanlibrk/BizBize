import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import tones from '../../config/chat-push-tones.json';

const key = 'bizbize.notification-tone.v1';
export type ChatPushTone = 'silent' | keyof typeof tones;
export const hasPushToneSettings = Constants.expoConfig?.extra?.bizBizeChatPushTones === true;
export const validChatPushTone = (value:unknown): value is ChatPushTone =>
  value === 'silent' || (typeof value === 'string' && Object.hasOwn(tones,value));
export async function localChatPushTone(): Promise<ChatPushTone> {
  const value=await SecureStore.getItemAsync(key);
  return validChatPushTone(value) ? value : 'silent';
}
export async function storeChatPushTone(tone:ChatPushTone) {
  if (!validChatPushTone(tone)) throw new Error('invalid-push-tone');
  await SecureStore.setItemAsync(key,tone);
}
