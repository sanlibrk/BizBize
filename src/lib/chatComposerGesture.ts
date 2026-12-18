type ComposerDrag = { dx: number; dy: number; numberActiveTouches: number };

export function isComposerDismissDrag({ dx, dy, numberActiveTouches }: ComposerDrag): boolean {
  return numberActiveTouches === 1 && dy >= 12 && dy >= Math.abs(dx) * 1.4;
}

/**
 * The tap that focuses UIKit's text view must never become a dismissal drag
 * when the keyboard opens and moves the composer underneath that finger.
 */
export function createComposerDismissGesture() {
  let armed = false;
  return {
    begin(keyboardAlreadyShown: boolean, activeTouches: number) {
      armed = keyboardAlreadyShown && activeTouches === 1;
    },
    shouldCapture(gesture: ComposerDrag) {
      if (gesture.numberActiveTouches !== 1) armed = false;
      return armed && isComposerDismissDrag(gesture);
    },
    end() { armed = false; },
  };
}

export type StickerPanelMode = 'compact' | 'expanded';
export function stickerPanelHeights(windowHeight:number, lastKeyboardHeight?:number) {
  const viewport = Math.max(0, Number.isFinite(windowHeight) ? windowHeight : 0);
  const maxCompact = Math.floor(viewport*.52);
  const minimum = Math.min(208,maxCompact);
  const observed = Number.isFinite(lastKeyboardHeight) && lastKeyboardHeight!>=140 ? lastKeyboardHeight! : Math.round(viewport*.37);
  return {compact:Math.max(minimum,Math.min(maxCompact,Math.round(observed))),expanded:Math.floor(viewport*.68)};
}
export function isStickerPanelDrag({dx,dy,numberActiveTouches}:ComposerDrag) {
  return numberActiveTouches===1 && Math.abs(dy)>=8 && Math.abs(dy)>=1.4*Math.abs(dx);
}
export function stickerPanelDragHeight(mode:StickerPanelMode, dy:number, heights:ReturnType<typeof stickerPanelHeights>) {
  return Math.max(0,heights.compact-38,Math.min(heights.expanded,heights[mode]-dy));
}
export function finishStickerPanelDrag(mode:StickerPanelMode,dy:number,heights:ReturnType<typeof stickerPanelHeights>):StickerPanelMode|'dismiss' {
  const threshold=38;
  if (mode==='compact') return dy>=threshold ? 'dismiss' : dy<=-threshold ? 'expanded' : mode;
  if (dy>=heights.expanded-heights.compact+56) return 'dismiss';
  return dy>=threshold ? 'compact' : mode;
}
