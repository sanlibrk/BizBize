import { useColors } from './AppearanceProvider';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Keyboard, Modal, Pressable, Text, View } from 'react-native';
import { AudioQuality, createAudioPlayer, RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { Check, Mic, Pause, Play, Send, Square, Trash2 } from 'lucide-react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from '../i18n/provider';
import { errorSource } from '../i18n/translate';
import { MAX_VOICE_SECONDS, validVoiceRecording, voiceAudioMode, voiceTimeLabel, voiceProgress } from '../lib/voiceNote';

type PlayableVoice = { id: string; voice_bytes?: import('firebase/firestore').Bytes; voice_seconds?: number };

const preset = { ...RecordingPresets.HIGH_QUALITY, sampleRate: 22050, bitRate: 32000, numberOfChannels: 1,
  ios: { ...RecordingPresets.HIGH_QUALITY.ios, audioQuality: AudioQuality.MEDIUM } };
const clean = (file?: File) => { try { if (file?.exists) file.delete(); } catch { /* cache is OS-managed */ } };
const removeUri = (uri: string | null) => { if (uri?.startsWith('file://')) clean(new File(uri)); };
const mode = (recording: boolean, userPlayback = false) => setAudioModeAsync(voiceAudioMode(recording, userPlayback));

function VoiceAction({id,label,icon,onPress,disabled=false,busy=false,filled=false}:{
  id:string; label:string; icon:React.ReactNode; onPress:()=>void;
  disabled?:boolean; busy?:boolean; filled?:boolean;
}) {
  const C=useColors();
  const {t}=useTranslation();
  return <Pressable testID={id} accessibilityRole="button" accessibilityLabel={t(label)}
    accessibilityState={{disabled,busy}} disabled={disabled} onPress={onPress}
    style={{width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center',
      backgroundColor:filled ? C.pink : C.pale,opacity:disabled ? .48 : 1}}>
    {icon}
  </Pressable>;
}

export function VoiceComposer({ send, stopPlayback, recordingChanged, attach = false, compact = false, hideIdle = false }: {
  send: (bytes: Uint8Array, duration: number) => Promise<void>; stopPlayback: () => void; recordingChanged: (active: boolean) => void; attach?: boolean; compact?: boolean; hideIdle?: boolean;
}) {
  const C = useColors();

  const { t } = useTranslation();
  const recorder = useAudioRecorder(preset);
  const [draft, setDraft] = useState<{ bytes: Uint8Array; seconds: number }>();
  const previewPlayer = useVoicePlayback('recording-preview');
  const [elapsed,setElapsed] = useState(0);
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
  useEffect(() => {
    if (phase !== 'recording') return;
    const tick=() => setElapsed(Math.min(MAX_VOICE_SECONDS, Math.floor((Date.now()-started.current)/1000)));
    tick();
    const interval=setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [phase]);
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
      previewPlayer.stop();
      setElapsed(0);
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
      setDraft(undefined);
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
    previewPlayer.stop();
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
  const blocked = phase === 'preparing' || phase === 'working';
  const visible = phase === 'recording' || phase === 'working' || !!draft;
  const cancel = () => {
    if (blocked) return;
    previewPlayer.stop();
    if (draft) setDraft(undefined); else void finish(false);
  };
  return <>
    {!hideIdle && <VoiceAction id="chat-voice-control" label="Ses kaydet"
      icon={<Mic size={21} color={compact ? '#fff' : C.pink}/>} onPress={() => void start()}
      disabled={blocked || visible} busy={blocked} filled={compact}/>}
    <Modal visible={visible} transparent animationType="fade" onRequestClose={cancel}>
      <SafeAreaProvider>
        <SafeAreaView edges={['bottom','left','right']} accessibilityViewIsModal
          style={{ flex:1, justifyContent:'flex-end', backgroundColor:'#0004' }}>
          <View style={{ width:'100%',maxWidth:540,alignSelf:'center',padding:16,gap:12,
            backgroundColor:C.white,borderTopLeftRadius:24,borderTopRightRadius:24 }}>
            {draft ? <VoicePlayButton message={{id:'draft',voice_seconds:draft.seconds}}
              playing={previewPlayer.playing==='draft'} position={previewPlayer.positionFor('draft')}
              onSeek={seconds=>previewPlayer.seek('draft',seconds)}
              onPress={() => {
                if (!blocked) void previewPlayer.playBytes('draft', draft.bytes, draft.seconds)
                  .catch(() => Alert.alert(t('Sesli mesaj oynatılamadı.')));
              }} />
              : <View accessibilityLabel={t(phase==='working'?'Kaydı durdur':'Ses kaydet')}
                style={{flexDirection:'row',alignItems:'center',gap:10,minHeight:44}}>
                <Mic size={20} color={C.pink}/>
                <VoiceTrack ratio={voiceProgress(elapsed,MAX_VOICE_SECONDS)} />
                <Text style={{color:C.ink,fontVariant:['tabular-nums']}}>{voiceTimeLabel(elapsed)}</Text>
              </View>}
            <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
              <VoiceAction id="voice-draft-discard" label="Ses kaydını kaldır"
                icon={<Trash2 color={C.pink} size={23}/>} onPress={cancel} disabled={blocked} busy={blocked}/>
              {draft
                ? <VoiceAction id="voice-draft-record-again" label="Ses kaydet"
                  icon={<Mic color={C.pink} size={22}/>} disabled={blocked} busy={blocked}
                  onPress={() => void start()}/>
                : <VoiceAction id="chat-voice-action" label="Kaydı durdur" icon={<Square color="#fff" size={20}/>}
                  onPress={() => void finish(true)} disabled={blocked} busy={blocked} filled/>}
              {draft
                ? <VoiceAction id="chat-voice-action" label={attach ? 'Ses kaydını ekle' : 'Ses kaydını gönder'}
                  icon={attach ? <Check color="#fff" size={23}/> : <Send color="#fff" size={21}/>}
                  onPress={() => void confirm()} disabled={blocked} busy={blocked} filled/>
                : <View style={{width:48}}/>}
            </View>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  </>;
}

export function useVoicePlayback(scope: string) {
  const item = useRef<{ id:string; player:ReturnType<typeof createAudioPlayer>; file:File } | undefined>(undefined);
  const generation = useRef(0);
  const [playing, setPlaying] = useState<string>();
  const [progress,setProgress] = useState<{id:string;seconds:number}>();
  const stop = () => {
    generation.current++;
    const old = item.current;
    if (old) { item.current = undefined; old.player.remove(); clean(old.file); }
    setPlaying(undefined);
    setProgress(undefined);
  };
  useEffect(() => {
    const bg = AppState.addEventListener('change', state => { if (state !== 'active') stop(); });
    return () => { bg.remove(); stop(); };
  }, [scope]);
  async function playBytes(id:string, bytes:Uint8Array, seconds:number) {
    const existing=item.current;
    if(existing?.id===id) {
      if(existing.player.playing) { existing.player.pause(); setPlaying(undefined); }
      else { existing.player.play(); setPlaying(id); }
      return;
    }
    stop();
    if (!validVoiceRecording(bytes, seconds)) throw new Error('Invalid voice note');
    const ticket = generation.current;
    await mode(false, true);
    if (ticket !== generation.current) return;
    const file = new File(Paths.cache, `biz-voice-${randomUUID()}.m4a`);
    try {
      await file.write(bytes);
      if (ticket !== generation.current) { clean(file); return; }
      const player = createAudioPlayer(file.uri,{updateInterval:250});
      item.current = { id, player, file };
      player.addListener('playbackStatusUpdate', status => {
        if(ticket !== generation.current) return;
        if(status.didJustFinish) { stop(); return; }
        if(Number.isFinite(status.currentTime)) setProgress({id,seconds:status.currentTime});
      });
      player.play();
      setPlaying(id);
    } catch (error) { clean(file); if (ticket === generation.current) stop(); throw error; }
  }
  async function play(message:PlayableVoice) {
    if(message.voice_bytes && message.voice_seconds)
      await playBytes(message.id,message.voice_bytes.toUint8Array(),message.voice_seconds);
  }
  function seek(id:string, seconds:number) {
    const track=item.current;
    if(track?.id!==id || !Number.isFinite(seconds)) return;
    void track.player.seekTo(Math.max(0,seconds)).catch(() => {});
  }
  return { play, playBytes, playing, stop, seek, positionFor:(id:string)=>progress?.id===id?progress.seconds:undefined };
}

function VoiceTrack({ratio}:{ratio:number}) {
  const C=useColors();
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{flex:1,height:3,borderRadius:2,backgroundColor:C.muted,justifyContent:'center'}}>
    <View style={{width:`${Math.round(ratio*100)}%`,height:3,borderRadius:2,backgroundColor:C.pink}}/>
    <View style={{position:'absolute',left:`${Math.round(ratio*100)}%`,marginLeft:-5,width:10,height:10,
      borderRadius:5,backgroundColor:C.pink}}/>
  </View>;
}

export function VoicePlayButton({message,playing,position,onPress,onSeek,avatar}:{
  message:PlayableVoice; playing:boolean; position?:number; onPress:()=>void; onSeek?:(seconds:number)=>void; avatar?:React.ReactNode;
}) {
  const C=useColors();
  const {t}=useTranslation();
  const [width,setWidth]=useState(0);
  const duration=message.voice_seconds??0;
  const track=<VoiceTrack ratio={voiceProgress(position??0,duration)}/>;
  const interactive=position!==undefined && !!onSeek;
  return <View style={{flexDirection:'row',alignItems:'center',gap:10,minWidth:160,
    minHeight:44,paddingHorizontal:6,borderRadius:24,backgroundColor:C.pale}}>
    {avatar && <View accessible={false} style={{marginLeft:4}}>
      {avatar}
      <View style={{position:'absolute',right:-4,bottom:-2,backgroundColor:C.pale,borderRadius:8,padding:2}}>
        <Mic size={12} color={C.pink}/>
      </View>
    </View>}
    <Pressable testID={message.id === 'draft' ? 'voice-draft-play' : 'chat-voice-play'}
      accessibilityRole="button" accessibilityLabel={t(playing?'Oynatmayı durdur':'Sesli mesajı oynat')}
      onPress={onPress} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}>
      {playing?<Pause size={21} color={C.pink}/>:<Play size={21} color={C.pink}/>}
    </Pressable>
    {interactive?<Pressable accessibilityRole="adjustable" accessibilityLabel={t('Sesli mesaj')}
      accessibilityValue={{min:0,max:duration,now:Math.floor(position)}}
      accessibilityActions={[{name:'increment'},{name:'decrement'}]}
      onAccessibilityAction={event=>onSeek(Math.max(0,Math.min(duration,position+(event.nativeEvent.actionName==='increment'?1:-1))))}
      onLayout={event=>setWidth(event.nativeEvent.layout.width)}
      onPress={event=>onSeek(voiceProgress(event.nativeEvent.locationX,width)*duration)}
      style={{flex:1,minWidth:64,minHeight:44,flexDirection:'row',alignItems:'center'}}>
      <View pointerEvents="none" style={{flex:1}}>{track}</View>
    </Pressable>:<View style={{flex:1,minWidth:64}}>{track}</View>}
    <Text style={{color:C.ink,fontVariant:['tabular-nums'],paddingRight:10}}>{voiceTimeLabel(position??duration)}</Text>
  </View>;
}
