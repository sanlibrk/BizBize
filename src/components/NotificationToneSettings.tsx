import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { Play, Square } from 'lucide-react-native';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useTranslation } from '../i18n/provider';
import { changeChatPushTone } from '../lib/chatPushDevice';
import { localChatPushTone, type ChatPushTone } from '../lib/notificationTones';
import { Body, Heading } from './ui';
import { useColors } from './AppearanceProvider';
import { isArabicScript } from '../i18n/languages';

const clips = {
  chime: require('../../assets/notification-tones/biz_chime.wav'),
  ripple: require('../../assets/notification-tones/biz_ripple.wav'),
  spark: require('../../assets/notification-tones/biz_spark.wav'),
  dawn: require('../../assets/notification-tones/biz_dawn.wav'),
  pulse: require('../../assets/notification-tones/biz_pulse.wav'),
  echo: require('../../assets/notification-tones/biz_echo.wav'),
  crystal: require('../../assets/notification-tones/biz_crystal.wav'),
} as const satisfies Record<Exclude<ChatPushTone, 'silent' | 'system'>, number>;
type Clip = keyof typeof clips;
const options = ['silent','system',...Object.keys(clips) as Clip[]] as const;
const copy = {
  tr: { title:'Bildirim sesi', detail:'Bu cihaz için seç. iPhone ses izni, sessiz mod ve Odak ayarları geçerlidir.',
    silent:'Sessiz (mevcut varsayılan)', system:'iPhone sistem sesi', chime:'Çan', ripple:'Dalga', spark:'Kıvılcım', dawn:"Şafak", pulse:"Nabız", echo:"Yankı", crystal:"Kristal",
    play:'Önizlemeyi dinle', stop:'Önizlemeyi durdur', saved:'Bu cihazın bildirim ayarına kaydedildi.',
    off:'Bu cihazda saklandı. Mesaj bildirimlerini burada açınca uygulanır.',
    disabled:'Seçim kaydedildi. Ses için iPhone bildirim ayarlarını kontrol et.',
    error:'Seçimin bildirim hizmetinde doğrulanmadı. Tekrar dene; önizleme ayrı çalışır.',
    previewError:'Önizleme oynatılamadı.', systemHint:'Sistem sesini iPhone belirler; önizleme yalnız BizBize sesleri içindir.' },
  en: { title:'Notification sound', detail:'Choose for this device. iPhone sound permission, silent mode and Focus still apply.',
    silent:'Silent (current default)', system:'iPhone system sound', chime:'Chime', ripple:'Ripple', spark:'Spark', dawn:"Dawn", pulse:"Pulse", echo:"Echo", crystal:"Crystal",
    play:'Play preview', stop:'Stop preview', saved:'Saved to this device’s notification registration.',
    off:'Saved on this device. It applies when message alerts are enabled here.',
    disabled:'Choice saved. Check the iPhone notification sound permission.',
    error:'The notification service did not confirm the selection. Try again; previews work independently.',
    previewError:'Could not play preview.', systemHint:'iPhone chooses its own system sound. Only BizBize tones can be previewed here.' },
  de: { title:'Mitteilungston', detail:'Wähle für dieses Gerät. Tonberechtigung, Stummmodus und Fokus des iPhones gelten weiterhin.',
    silent:'Lautlos (bisheriger Standard)', system:'iPhone-Systemton', chime:'Glocke', ripple:'Welle', spark:'Funke', dawn:"Morgengrauen", pulse:"Puls", echo:"Echo", crystal:"Kristall",
    play:'Vorschau abspielen', stop:'Vorschau stoppen', saved:'Für die Mitteilungen auf diesem Gerät gespeichert.',
    off:'Auf diesem Gerät gespeichert. Der Ton gilt, sobald Mitteilungen hier aktiv sind.',
    disabled:'Auswahl gespeichert. Prüfe die Tonberechtigung in den iPhone-Einstellungen.',
    error:'Der Mitteilungsdienst hat die Auswahl nicht bestätigt. Versuche es erneut. Die Vorschau ist unabhängig.',
    previewError:'Die Vorschau konnte nicht abgespielt werden.', systemHint:'Den Systemton bestimmt das iPhone. Hier lassen sich nur BizBize-Töne vorhören.' },
} as const;

export function NotificationToneSettings({uid,pairId}:{uid:string;pairId:string}) {
  const { language, t } = useTranslation();
  const m = language === 'tr' || language === 'en' || language === 'de'
    ? copy[language]
    : Object.fromEntries(Object.entries(copy.tr).map(([key, source]) => [key, t(source)])) as Record<keyof typeof copy.tr, string>;
  const colors=useColors();
  const [selected,setSelected]=useState<ChatPushTone>();
  const [busy,setBusy]=useState(false), [message,setMessage]=useState<'saved'|'off'|'disabled'|'error'|'previewError'>();
  const [activeClip,setActiveClip]=useState<Clip>();
  const player=useAudioPlayer(null);
  const status=useAudioPlayerStatus(player);
  const version=useRef(0), live=useRef(false);
  useEffect(()=>{
    live.current=true;
    void localChatPushTone().then(tone=>{if(live.current)setSelected(tone);}).catch(()=>{if(live.current)setSelected('silent');});
    const change=AppState.addEventListener('change',state=>{
      if(state!=='active'){version.current++;player.pause();setActiveClip(undefined);}
    });
    return ()=>{live.current=false;change.remove();};
  },[player]);
  const select=async(tone:ChatPushTone)=>{
    if(busy)return;
    setBusy(true);setMessage(undefined);setSelected(tone);
    try {
      const result=await changeChatPushTone(uid,pairId,tone);
      if(live.current)setMessage(result==='system-off' ? 'disabled' : result);
    } catch {if(live.current)setMessage('error');}
    finally {if(live.current)setBusy(false);}
  };
  const preview=async(clip:Clip)=>{
    const i=++version.current;
    try {
      if(activeClip===clip && status.playing){player.pause();setActiveClip(undefined);return;}
      await setAudioModeAsync({playsInSilentMode:false,allowsRecording:false,shouldPlayInBackground:false,interruptionMode:'doNotMix'});
      if(!live.current||version.current!==i)return;
      player.replace(clips[clip]);setActiveClip(clip);player.play();
    } catch {if(live.current)setMessage('previewError');}
  };
  return <View style={{gap:8,borderTopWidth:1,borderColor:colors.line,paddingTop:15}}>
    <Heading size={18}>{m.title}</Heading><Body muted>{m.detail}</Body>
    <View accessibilityRole="radiogroup" style={{gap:5}}>
      {options.map(tone=>{
        const clip=tone !== 'silent' && tone !== 'system' ? tone : undefined;
        const playing=!!clip&&activeClip===clip&&status.playing;
        return <View key={tone} style={{ flexDirection:'row',alignItems:'center',gap:8 }}>
          <Pressable testID={`notification-tone-${tone}`} accessibilityRole="radio"
            accessibilityState={{checked:selected===tone,disabled:busy||!selected}} disabled={busy||!selected}
            style={{ flex:1,minHeight:44,justifyContent:'center',paddingHorizontal:9,borderRadius:8,
              backgroundColor:selected===tone ? colors.pale : colors.white }} onPress={()=>void select(tone)}>
            <Text style={[{color:colors.ink}, isArabicScript(m[tone]) && {writingDirection:'rtl', textAlign:'right'}]}>{selected===tone?'✓ ':''}{m[tone]}</Text>
          </Pressable>
          {clip && <Pressable testID={`notification-tone-preview-${clip}`} accessibilityRole="button"
            accessibilityLabel={`${playing?m.stop:m.play}: ${m[tone]}`}
            style={{ minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center' }} onPress={()=>void preview(clip)}>
            {playing?<Square size={17} color={colors.pink}/>:<Play size={17} color={colors.pink}/>}
          </Pressable>}
        </View>;
      })}
    </View>
    <Body muted>{m.systemHint}</Body>
    {!!message && <View accessibilityLiveRegion="polite"><Body muted>{m[message]}</Body></View>}
  </View>;
}
