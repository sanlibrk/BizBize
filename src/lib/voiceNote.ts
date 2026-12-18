export const MAX_VOICE_BYTES = 80_000;
export const MAX_VOICE_SECONDS = 15;
export const VOICE_PLACEHOLDER = 'Sesli mesaj';
export const voiceNotesEnabled = process.env.EXPO_PUBLIC_FIREBASE_VOICE_NOTES === '1';
export function validVoiceRecording(bytes: Uint8Array, duration: number): boolean {
  return bytes.length > 16 && bytes.length <= MAX_VOICE_BYTES
    && Number.isInteger(duration) && duration >= 1 && duration <= MAX_VOICE_SECONDS
    && bytes[4] === 102 && bytes[5] === 116 && bytes[6] === 121 && bytes[7] === 112;
}

export const MEMORY_VOICE_PLACEHOLDER = 'Sesli anı';

// Expo Audio on iOS rejects allowsRecording=true with playsInSilentMode=false.
// User-triggered playback must be audible even in silent mode; idle never enables recording.
export function voiceAudioMode(recording: boolean, userPlayback = false) {
  return {
    allowsRecording: recording,
    playsInSilentMode: recording || userPlayback,
    allowsBackgroundRecording: false,
    shouldPlayInBackground: false,
    interruptionMode: 'doNotMix' as const,
  };
}
