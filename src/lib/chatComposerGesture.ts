type ComposerDrag = { dx: number; dy: number; numberActiveTouches: number };

export function isComposerDismissDrag({ dx, dy, numberActiveTouches }: ComposerDrag): boolean {
  return numberActiveTouches === 1 && dy >= 12 && dy >= Math.abs(dx) * 1.4;
}
