export const MESSAGE_REPLY_ACTION = 'replyToMessage';

type ReplyGesture = { dx: number; dy: number; numberActiveTouches: number };
export function isChatReplySwipe({ dx, dy, numberActiveTouches }: ReplyGesture, release = false): boolean {
  return (release ? numberActiveTouches <= 1 : numberActiveTouches === 1) && dx >= (release ? 36 : 14) && dx >= Math.abs(dy) * 2.3;
}
export function validChatReplyId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value);
}
export function chatQuoteExcerpt(body: string): string {
  return body.trim().replace(/\s+/g, ' ').slice(0, 150);
}

export function createChatReplyGestureHandlers(onReply: () => void, onDrag?: (distance: number) => void) {
  let active = false;
  let cancelled = false;
  const reset = () => { active = false; cancelled = false; onDrag?.(0); };
  return {
    onMoveShouldSetPanResponderCapture: (_event: unknown, gesture: ReplyGesture) => isChatReplySwipe(gesture),
    onPanResponderGrant: () => { active = true; cancelled = false; },
    onPanResponderStart: (_event: unknown, gesture: ReplyGesture) => {
      if (gesture.numberActiveTouches > 1) { cancelled = true; onDrag?.(0); }
    },
    onPanResponderMove: (_event: unknown, gesture: ReplyGesture) => {
      if (gesture.numberActiveTouches > 1) cancelled = true;
      if (active) onDrag?.(cancelled ? 0 : Math.max(0, Math.min(48, gesture.dx)));
    },
    onPanResponderRelease: (_event: unknown, gesture: ReplyGesture) => {
      const shouldReply = active && !cancelled && isChatReplySwipe(gesture, true);
      reset();
      if (shouldReply) onReply();
    },
    onPanResponderTerminate: reset,
  };
}
