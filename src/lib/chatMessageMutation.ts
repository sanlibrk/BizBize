export const chatMessageMutationsEnabled = process.env.EXPO_PUBLIC_FIREBASE_CHAT_MUTATIONS === '1';
export const CHAT_EDIT_WINDOW_MS = 15 * 60 * 1000;
export const CHAT_DELETED_BODY = 'Bu mesaj silindi';
export const MESSAGE_EDIT_ACTION = 'editMessage';
export const MESSAGE_DELETE_ACTION = 'deleteMessageForEveryone';
export const MESSAGE_HIDE_ACTION = 'hideMessageForMe';
export const MESSAGE_COPY_ACTION = 'copyMessage';

export function chatMessageDeleted(message:{ deleted_at?: unknown }):boolean {
  return message.deleted_at != null;
}
function ms(value:unknown) {
  return value && typeof value === 'object' && 'toMillis' in value && typeof value.toMillis === 'function'
    ? Number(value.toMillis()) : NaN;
}
type Candidate = {
  author_id?:unknown; kind?:unknown; deleted_at?:unknown; server_created_at?:unknown; push_queued_at?:unknown;
  photo_bytes?:unknown; photo_width?:unknown; photo_height?:unknown; photo_sticker?:unknown;
  sticker_id?:unknown; voice_bytes?:unknown; voice_seconds?:unknown; task_scope?:unknown;
  view_once?:unknown; view_once_photo?:unknown; body?:unknown;
};
export function canDeleteOwnChatMessage(message:Candidate, viewer:string):boolean {
  return Boolean(viewer) && message.kind === 'text' && message.author_id === viewer && !chatMessageDeleted(message);
}
export function chatMutationDeadline(message: Candidate): number {
  return ms(message.server_created_at ?? message.push_queued_at) + CHAT_EDIT_WINDOW_MS;
}
export function canDeleteOwnChatMessageForEveryone(message:Candidate,viewer:string,now=Date.now()):boolean {
  if (!canDeleteOwnChatMessage(message,viewer) || message.view_once===true) return false;
  const deadline = chatMutationDeadline(message);
  return Number.isFinite(deadline) && deadline - CHAT_EDIT_WINDOW_MS <= now && now <= deadline;
}
export function copyableChatText(message:Candidate):string|undefined {
  return message.kind==='text' && !chatMessageDeleted(message) && typeof message.body==='string' && message.body.trim()
    && !['photo_bytes','photo_width','photo_height','photo_sticker','sticker_id','voice_bytes','voice_seconds','task_scope',
      'view_once','view_once_photo','photo_view_once','view_once_state']
      .some(key=>key in message) ? message.body : undefined;
}
export function canEditOwnChatMessage(message:Candidate,viewer:string,now=Date.now()):boolean {
  return canDeleteOwnChatMessageForEveryone(message,viewer,now) && copyableChatText(message)!==undefined;
}
export function decodeLocallyHiddenMessages(raw:string|null):string[] {
  try {
    const parsed:unknown=raw && raw.length<=600000 ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? [...new Set(parsed.filter((id):id is string=>typeof id==='string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id)))].slice(0,5000) : [];
  } catch { return []; }
}
