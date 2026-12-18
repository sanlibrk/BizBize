import { useColors } from './AppearanceProvider';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Keyboard, Modal, Pressable, Text, View } from 'react-native';
import { AudioQuality, createAudioPlayer, RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { Mic, Play, Square } from 'lucide-react-native';
import { useTranslation } from '../i18n/provider';
import { errorSource } from '../i18n/translate';
import { MAX_VOICE_SECONDS, validVoiceRecording, voiceAudioMode } from '../lib/voiceNote';

type PlayableVoice = { id: string; voice_bytes?: import('firebase/firestore').Bytes; voice_seconds?: number };

const preset = { ...RecordingPresets.HIGH_QUALITY, sampleRate: 22050, bitRate: 32000, numberOfChannels: 1,
  ios: { ...RecordingPresets.HIGH_QUALITY.ios, audioQuality: AudioQuality.MEDIUM } };
const clean = (file?: File) => { try { if (file?.exists) file.delete(); } catch { /* cache is OS-managed */ } };
const removeUri = (uri: string | null) => { if (uri?.startsWith('file://')) clean(new File(uri)); };
const mode = (recording: boolean, userPlayback = false) => setAudioModeAsync(voiceAudioMode(recording, userPlayback));

export function VoiceComposer({ send, stopPlayback, recordingChanged, attach = false, compact = false, hideIdle = false }: {
  send: (bytes: Uint8Array, duration: number) => Promise<void>; stopPlayback: () => void; recordingChanged: (active: boolean) => void; attach?: boolean; compact?: boolean; hideIdle?: boolean;
}) {
  const C = useColors();

  const { t } = useTranslation();
  const recorder = useAudioRecorder(preset);
  const [draft, setDraft] = useState<{ bytes: Uint8Array; seconds: number }>();
  const [phase, setPhase] = useState<'idle' | 'preparing' | 'recording' | 'working'>('idle');
  const current = useRef(phase);
  const active = useRef(true);
  const started = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const state = (value: typeof phase) => { current.current = value; recordingChanged(value === 'recording' || value === 'preparing'); if (active.current) setPhase(value); };
  async function finish(keep: boolean) {
    if (current.current !== 'recording') return;
    state('working');
    clearTimeout(timer.current);
    try {
      const seconds = Math.min(MAX_VOICE_SECONDS, Math.ceil((recorder.getStatus().durationMillis || (Date.now() - started.current)) / 1000));
      // Finalize paused/interrupted clips too; native stop is a no-op after automatic finish.
      await recorder.stop();
      if (keep && active.current && recorder.uri) {
        const bytes = await new File(recorder.uri).bytes();
        if (!validVoiceRecording(bytes, seconds)) throw new Error('voice format');
        if (active.current) setDraft({ bytes, seconds });
      }
    } catch { if (keep && active.current) Alert.alert(t('Ses kaydı alınamadı.')); }
    finally {
      removeUri(recorder.uri);
      await mode(false).catch(() => {});
      state('idle');
    }
  }
  useEffect(() => {
    active.current = true;
    const background = AppState.addEventListener('change', next => {
      if (next !== 'active') void finish(false);
    });
    return () => {
      active.current = false;
      background.remove();
      clearTimeout(timer.current);
      if (current.current === 'recording') void finish(false);
    };
    // Recorder and its lifecycle belong to this keyed composer, not the rendered phase.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder]);
  async function start() {
    if (current.current !== 'idle') return;
    state('preparing');
    let recordingMode = false;
    try {
      if (!(await requestRecordingPermissionsAsync()).granted) {
        if (active.current) Alert.alert(t('Ses kaydı için mikrofon izni gerekiyor.'));
        return;
      }
      if (!active.current || AppState.currentState !== 'active') return;
      stopPlayback();
      Keyboard.dismiss();
      await mode(true); recordingMode = true;
      if (!active.current) return;
      await recorder.prepareToRecordAsync();
      if (!active.current || AppState.currentState !== 'active') {
        await recorder.stop().catch(() => {});
        removeUri(recorder.uri);
        return;
      }
      recorder.record({ forDuration: MAX_VOICE_SECONDS });
      // Native status can report the requested state even when the microphone did not start.
      if (!recorder.isRecording) {
        await recorder.stop().catch(() => {});
        throw new Error('Recorder did not start');
      }
      started.current = Date.now();
      state('recording');
      timer.current = setTimeout(() => void finish(true), MAX_VOICE_SECONDS * 1000);
    } catch {
      removeUri(recorder.uri);
      if (active.current) Alert.alert(t('Ses kaydı alınamadı.'));
    } finally {
      if (current.current !== ('recording' as typeof phase)) {
        if (recordingMode) await mode(false).catch(() => {});
        state('idle');
      }
    }
  }
  async function confirm() {
    if (!draft || current.current !== 'idle') return;
    state('working');
    try { await send(draft.bytes, draft.seconds); if (active.current) setDraft(undefined); }
    catch (error) {
      if (active.current) {
        const title = attach ? 'Ses kaydı eklenemedi.' : 'Sesli mesaj gönderilemedi.';
        const detail = errorSource(error, title);
        Alert.alert(t(title), detail === title ? undefined : t(detail));
      }
    }
    finally { state('idle'); }
  }
  const label = draft ? t(attach ? 'Ses kaydını ekle' : 'Ses kaydını gönder') : phase === 'recording' ? t('Kaydı durdur') : t('Ses kaydet');
  const blocked = phase === 'preparing' || phase === 'working';
  const cancel = () => { if (!blocked) { if (draft) setDraft(undefined); else void finish(false); } };
  const action = () => { if (draft) void confirm(); else if (phase === 'recording') void finish(true); else void start(); };
  const target = { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 } as const;
  const controls = <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8 }}>
    {(draft || phase === 'recording') && <Pressable accessibilityRole="button" onPress={cancel}
      disabled={blocked} style={target}><Text style={{ color: C.pink }}>{t('Vazgeç')}</Text></Pressable>}
    <Pressable testID={compact ? 'chat-voice-action' : 'chat-voice-control'} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ busy: blocked, disabled: blocked }} disabled={blocked} style={target} onPress={action}>
      {draft ? <Text style={{ color: C.pink }}>{draft.seconds}s {t(attach ? 'Ekle' : 'Gönder')}</Text>
        : phase === 'recording' ? <Square size={22} color={C.pink} /> : <Mic size={23} color={C.pink} />}
    </Pressable>
  </View>;
  if (!compact) return controls;
  const modalVisible = phase === 'recording' || !!draft;
  return <>
    {!hideIdle && <Pressable testID="chat-voice-control" accessibilityRole="button" accessibilityLabel={t('Ses kaydet')}
      accessibilityState={{ busy: blocked, disabled: blocked || modalVisible }}
      disabled={blocked || modalVisible} style={[target, { borderRadius:22, backgroundColor:C.pink }]} onPress={() => void start()}>
      <Mic size={20} color="#fff" />
    </Pressable>}
    <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={cancel}>
      <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: '#0006', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <View style={{ width: '100%', maxWidth: 380, padding: 16, backgroundColor: C.white, borderRadius: 18 }}>
          <Text style={{ color: C.ink }}>{label}</Text>
          {controls}
        </View>
      </View>
    </Modal>
  </>;
}

export function useVoicePlayback(scope: string) {
  const item = useRef<{ player: ReturnType<typeof createAudioPlayer>; file: File } | undefined>(undefined);
  const generation = useRef(0);
  const [playing, setPlaying] = useState<string>();
  const stop = () => {
    generation.current++;
    const old = item.current;
    if (old) { item.current = undefined; old.player.remove(); clean(old.file); }
    setPlaying(undefined);
  };
  useEffect(() => {
    const bg = AppState.addEventListener('change', state => { if (state !== 'active') stop(); });
    return () => { bg.remove(); stop(); };
  }, [scope]);
  async function play(message: PlayableVoice) {
    const toggleOff = playing === message.id;
    stop();
    if (toggleOff || !message.voice_bytes || !message.voice_seconds) return;
    const bytes = message.voice_bytes.toUint8Array();
    if (!validVoiceRecording(bytes, message.voice_seconds)) throw new Error('Invalid voice note');
    const ticket = generation.current;
    await mode(false, true);
    if (ticket !== generation.current) return;
    const file = new File(Paths.cache, `biz-voice-${randomUUID()}.m4a`);
    try {
      await file.write(bytes);
      if (ticket !== generation.current) { clean(file); return; }
      const player = createAudioPlayer(file.uri);
      item.current = { player, file };
      player.addListener('playbackStatusUpdate', status => {
        if (status.didJustFinish && ticket === generation.current) stop();
      });
      player.play();
      setPlaying(message.id);
    } catch (error) { clean(file); if (ticket === generation.current) stop(); throw error; }
  }
  return { play, playing, stop };
}

export function VoicePlayButton({ message, playing, onPress }: {
  message: PlayableVoice; playing: boolean; onPress: () => void;
}) {
  const C = useColors();

  const { t } = useTranslation();
  return <Pressable accessibilityRole="button" accessibilityLabel={playing ? t('Oynatmayı durdur') : t('Sesli mesajı oynat')}
    onPress={onPress} testID="chat-voice-play" style={{ flexDirection: 'row', gap: 7, alignItems: 'center', minHeight: 44, paddingHorizontal: 12 }}>
    {playing ? <Square size={18} color={C.pink} /> : <Play size={18} color={C.pink} />}
    <Text style={{ color: C.ink }}>{message.voice_seconds}s</Text>
  </Pressable>;
}
