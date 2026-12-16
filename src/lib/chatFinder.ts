import { chatMessageDeleted, copyableChatText } from './chatMessageMutation';
import { messageSticker, normalizeStickerSearch } from './chatStickers';
import { validChatReplyId } from './chatReply';
import type { Message } from '../types';

export const finderFilters=['all','starred','photo','voice','sticker','link'] as const;
export type FinderFilter=typeof finderFilters[number];
export const starredLimit=1000;
export function decodeStarred(raw:string|null):string[] {
  try {
    const list:unknown=JSON.parse(raw??'null');
    return Array.isArray(list)?[...new Set(list.filter(validChatReplyId))].slice(0,starredLimit):[];
  } catch { return []; }
}
export function finderEligible(message:Message) {
  return !chatMessageDeleted(message) && !message.view_once && validChatReplyId(message.id);
}
export function findChatMessages(messages:readonly Message[],pair:string,starred:ReadonlySet<string>,filter:FinderFilter,query:string):Message[] {
  const words=normalizeStickerSearch(query.slice(0,100).trim()).split(/\s+/).filter(Boolean);
  return messages.filter(message=>{
    if (message.couple_id!==pair || !finderEligible(message)) return false;
    const text=copyableChatText(message)??(message.kind==='task'?message.body:'');
    const sticker=messageSticker(message);
    if (filter==='starred'&&!starred.has(message.id))return false;
    if (filter==='photo'&&(!message.photo_bytes||message.photo_sticker))return false;
    if (filter==='voice'&&!message.voice_bytes)return false;
    if (filter==='sticker'&&!sticker&&!message.photo_sticker)return false;
    if (filter==='link'&&!/https?:\/\/[^\s]+/i.test(text))return false;
    const searchable=normalizeStickerSearch([text,...(sticker?.labels??[])].join(' '));
    return words.every(word=>searchable.includes(word));
  }).sort((a,b)=>b.created_at.localeCompare(a.created_at));
}
