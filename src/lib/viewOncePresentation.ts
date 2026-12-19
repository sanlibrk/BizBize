export const VIEW_ONCE_SECONDS = [15, 30, 60, 90, 120] as const;
export type ViewOnceSeconds = typeof VIEW_ONCE_SECONDS[number];

export type ViewOncePresentation = 'hidden' | 'unavailable' | 'available';

export function viewOncePresentation(ordinaryChat: boolean, hasTrustedSender: boolean): ViewOncePresentation {
  if (!ordinaryChat) return 'hidden';
  return hasTrustedSender ? 'available' : 'unavailable';
}

/** Strict selection: once never inherits the persistent photo sender. */
export function choosePhotoSender<T>(
  once: boolean,
  ordinary: (photo: T) => Promise<void>,
  onceOnly: ((photo: T) => Promise<void>) | undefined,
) {
  if (!once) return ordinary;
  if (!onceOnly) throw new Error('View-once photo service unavailable');
  return onceOnly;
}
