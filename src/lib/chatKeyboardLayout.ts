type Frame = { screenY: number; width: number; height: number };

/** The root SafeAreaView already excludes its home-indicator inset. */
export function dockedChatKeyboard(frame: Frame, viewport: { width: number; height: number }, bottomInset: number) {
  if (![frame.screenY, frame.width, frame.height, viewport.width, viewport.height, bottomInset].every(Number.isFinite)
    || frame.height <= 0 || frame.screenY <= 0 || frame.screenY >= viewport.height
    || frame.width < viewport.width - 2 || frame.screenY + frame.height < viewport.height - 2) {
    return { inset:0, keyboardHeight:0 };
  }
  const keyboardHeight=Math.min(frame.height, viewport.height-frame.screenY);
  return { inset:Math.max(0,keyboardHeight-Math.max(0,bottomInset)), keyboardHeight };
}
