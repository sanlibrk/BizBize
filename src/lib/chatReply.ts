export const MESSAGE_REPLY_ACTION = 'replyToMessage';

type ReplyGesture = { dx: number; dy: number; numberActiveTouches: number };
export function isChatReplySwipe({ dx, dy, numberActiveTouches }: ReplyGesture, release = false): boolean {
  return (release ? numberActiveTouches <= 1 : numberActiveTouches === 1) && dx >= (release ? 58 : 22) && dx >= Math.abs(dy) * 2.3;
}
export function validChatReplyId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value);
}
export function chatQuoteExcerpt(body: string): string {
  return body.trim().replace(/\s+/g, ' ').slice(0, 150);
}

export function createChatReplyGestureHandlers(onReply: () => void) {
  let cancelled = false;
  return {
    onMoveShouldSetPanResponderCapture: (_event: unknown, gesture: ReplyGesture) => isChatReplySwipe(gesture),
    onPanResponderGrant: () => { cancelled = false; },
    onPanResponderMove: (_event: unknown, gesture: ReplyGesture) => { if (gesture.numberActiveTouches > 1) cancelled = true; },
    onPanResponderRelease: (_event: unknown, gesture: ReplyGesture) => {
      if (!cancelled && isChatReplySwipe(gesture, true)) onReply();
    },
  };
}
