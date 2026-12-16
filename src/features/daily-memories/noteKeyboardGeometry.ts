type NoteKeyboardFrame = {
  inputContentTop: number;
  inputWindowTop: number;
  inputHeight: number;
  viewportWindowTop: number;
  keyboardWindowTop: number;
};

// The viewport starts below safe area and header. A native adjustment may have
// already moved the field, so only correct actual remaining overlap; never add
// keyboard height to the native content inset or move an already visible field.
export function noteKeyboardScrollTarget(frame: NoteKeyboardFrame, gap = 12): number | undefined {
  const { inputContentTop, inputWindowTop, inputHeight, viewportWindowTop, keyboardWindowTop } = frame;
  if (![inputContentTop, inputWindowTop, inputHeight, viewportWindowTop, keyboardWindowTop, gap].every(Number.isFinite)
      || inputHeight <= 0 || gap < 0 || keyboardWindowTop - viewportWindowTop < inputHeight + gap
      || inputWindowTop + inputHeight + gap <= keyboardWindowTop) return undefined;
  return Math.max(0, viewportWindowTop + inputContentTop + inputHeight + gap - keyboardWindowTop);
}
