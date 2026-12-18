export type PhotoMode = 'chat' | 'memory' | 'profile' | 'sticker';

export function photoSession(mode: PhotoMode) {
  const square = mode === 'profile' ? 'profile' as const : mode === 'sticker';
  return {
    square,
    chatControls: mode === 'chat',
    edge: mode === 'profile' ? 192 as const : mode === 'sticker' ? 448 as const : 1024 as const,
  };
}
