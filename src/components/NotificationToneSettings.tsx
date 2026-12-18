import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { Check, Pause, Play } from 'lucide-react-native';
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
  rex: require('../../assets/notification-tones/biz_rex.wav'),
  teddy: require('../../assets/notification-tones/biz_teddy.wav'),
  'biz-bize': require('../../assets/notification-tones/biz_bize.wav'),
  cam: require('../../assets/notification-tones/biz_cam.wav'),
  ahsap: require('../../assets/notification-tones/biz_ahsap.wav'),
  piyano: require('../../assets/notification-tones/biz_piyano.wav'),
  damla: require('../../assets/notification-tones/biz_damla.wav'),
  kivilcim: require('../../assets/notification-tones/biz_kivilcim.wav'),
  esinti: require('../../assets/notification-tones/biz_esinti.wav'),
  canim: require('../../assets/notification-tones/biz_canim.wav'),
  yorunge: require('../../assets/notification-tones/biz_yorunge.wav'),
  fisilti: require('../../assets/notification-tones/biz_fisilti.wav'),
  boncuk: require('../../assets/notification-tones/biz_boncuk.wav'),
} as const satisfies Record<Exclude<ChatPushTone, 'silent' | 'system'>, number>;
type Clip = keyof typeof clips;
const options: readonly ChatPushTone[] = ['silent','system','rex','teddy','biz-bize','cam','ahsap','piyano',
  'damla','kivilcim','esinti','canim','yorunge','fisilti','boncuk'];
const brandNames = { rex: 'Rex', teddy: 'Teddy', 'biz-bize': 'Biz Bize' } as const;
const instrumentNames = {
  tr: { cam: 'Cam', ahsap: 'Ahşap', piyano: 'Piyano' },
  en: { cam: 'Glass', ahsap: 'Wood', piyano: 'Piano' },
  de: { cam: 'Glas', ahsap: 'Holz', piyano: 'Klavier' },
  fr: { cam: 'Verre', ahsap: 'Bois', piyano: 'Piano' },
  ru: { cam: 'Стекло', ahsap: 'Дерево', piyano: 'Пианино' },
  ar: { cam: 'زجاج', ahsap: 'خشب', piyano: 'بيانو' },
  it: { cam: 'Vetro', ahsap: 'Legno', piyano: 'Pianoforte' },
  es: { cam: 'Cristal', ahsap: 'Madera', piyano: 'Piano' },
} as const;
const moodNames = {
  tr: { damla: 'Damla', kivilcim: 'Yıldız', esinti: 'Esinti', canim: 'Canım', yorunge: 'Yörünge', fisilti: 'Fısıltı', boncuk: 'Boncuk' },
  en: { damla: 'Drop', kivilcim: 'Star', esinti: 'Breeze', canim: 'Dear', yorunge: 'Orbit', fisilti: 'Whisper', boncuk: 'Bead' },
  de: { damla: 'Tropfen', kivilcim: 'Stern', esinti: 'Brise', canim: 'Liebling', yorunge: 'Umlaufbahn', fisilti: 'Flüstern', boncuk: 'Perle' },
  fr: { damla: 'Goutte', kivilcim: 'Étoile', esinti: 'Brise', canim: 'Mon cœur', yorunge: 'Orbite', fisilti: 'Murmure', boncuk: 'Perle' },
  ru: { damla: 'Капля', kivilcim: 'Звезда', esinti: 'Бриз', canim: 'Милый', yorunge: 'Орбита', fisilti: 'Шёпот', boncuk: 'Бусинка' },
  ar: { damla: 'قطرة', kivilcim: 'نجمة', esinti: 'نسيم', canim: 'حبيبي', yorunge: 'مدار', fisilti: 'همسة', boncuk: 'خرزة' },
  it: { damla: 'Goccia', kivilcim: 'Stella', esinti: 'Brezza', canim: 'Tesoro', yorunge: 'Orbita', fisilti: 'Sussurro', boncuk: 'Perlina' },
  es: { damla: 'Gota', kivilcim: 'Estrella', esinti: 'Brisa', canim: 'Cariño', yorunge: 'Órbita', fisilti: 'Susurro', boncuk: 'Perla' },
} as const;
const systemSettings = {
  tr: 'iPhone Ayarlar → Ses ve Dokunuş → Saptanmış Uyarılar bölümünden varsayılan tonu değiştirebilirsin. Bu değişiklik varsayılan sesi kullanan diğer uygulamaları da etkiler.',
  en: 'To change the default tone, go to iPhone Settings → Sounds & Haptics → Default Alerts. This also affects other apps that use the default tone.',
  de: 'Den Standardton änderst du am iPhone unter Einstellungen → Töne & Haptik → Standardhinweise. Das gilt auch für andere Apps, die den Standardton verwenden.',
  fr: 'Pour changer le son par défaut, ouvre Réglages → Sons et vibrations → Alertes par défaut sur l’iPhone. Ce choix touche aussi les autres apps utilisant ce son.',
  ru: 'Стандартный звук можно изменить на iPhone: «Настройки» → «Звуки, тактильные сигналы» → «Оповещения по умолчанию». Это влияет и на другие приложения, использующие этот звук.',
  ar: 'لتغيير الصوت الافتراضي على iPhone، انتقل إلى الإعدادات ← الأصوات والحس اللمسي ← التنبيهات الافتراضية. يؤثر ذلك أيضًا على التطبيقات الأخرى التي تستخدم الصوت الافتراضي.',
  it: 'Per cambiare il suono predefinito, vai su iPhone in Impostazioni → Suoni e feedback aptico → Avvisi di default. La modifica vale anche per le altre app che usano quel suono.',
  es: 'Para cambiar el tono por omisión, ve a Ajustes → Sonidos y vibraciones → Avisos por omisión en el iPhone. El cambio también se aplica a otras apps que usan ese tono.',
} as const;
const copy = {
  tr: { title:'Bildirim sesi', detail:'Bu cihaz için seç. iPhone ses izni, sessiz mod ve Odak ayarları geçerlidir.',
    silent:'Sessiz (mevcut varsayılan)', system:'iPhone varsayılan sesi', chime:'Çan', ripple:'Dalga', spark:'Kıvılcım', dawn:"Şafak", pulse:"Nabız", echo:"Yankı", crystal:"Kristal",
    play:'Önizlemeyi dinle', stop:'Önizlemeyi durdur', saved:'Bu cihazın bildirim ayarına kaydedildi.',
    off:'Bu cihazda saklandı. Mesaj bildirimlerini burada açınca uygulanır.',
    disabled:'Seçim kaydedildi. Ses için iPhone bildirim ayarlarını kontrol et.',
    error:'Seçimin bildirim hizmetinde doğrulanmadı. Tekrar dene; önizleme ayrı çalışır.',
    previewError:'Önizleme oynatılamadı.', systemHint:'Sistem sesini iPhone belirler; önizleme yalnız BizBize sesleri içindir.' },
  en: { title:'Notification sound', detail:'Choose for this device. iPhone sound permission, silent mode and Focus still apply.',
    silent:'Silent (current default)', system:'iPhone default sound', chime:'Chime', ripple:'Ripple', spark:'Spark', dawn:"Dawn", pulse:"Pulse", echo:"Echo", crystal:"Crystal",
    play:'Play preview', stop:'Stop preview', saved:'Saved to this device’s notification registration.',
    off:'Saved on this device. It applies when message alerts are enabled here.',
    disabled:'Choice saved. Check the iPhone notification sound permission.',
    error:'The notification service did not confirm the selection. Try again; previews work independently.',
    previewError:'Could not play preview.', systemHint:'iPhone chooses its own system sound. Only BizBize tones can be previewed here.' },
  de: { title:'Mitteilungston', detail:'Wähle für dieses Gerät. Tonberechtigung, Stummmodus und Fokus des iPhones gelten weiterhin.',
    silent:'Lautlos (bisheriger Standard)', system:'iPhone-Standardton', chime:'Glocke', ripple:'Welle', spark:'Funke', dawn:"Morgengrauen", pulse:"Puls", echo:"Echo", crystal:"Kristall",
    play:'Vorschau abspielen', stop:'Vorschau stoppen', saved:'Für die Mitteilungen auf diesem Gerät gespeichert.',
    off:'Auf diesem Gerät gespeichert. Der Ton gilt, sobald Mitteilungen hier aktiv sind.',
    disabled:'Auswahl gespeichert. Prüfe die Tonberechtigung in den iPhone-Einstellungen.',
    error:'Der Mitteilungsdienst hat die Auswahl nicht bestätigt. Versuche es erneut. Die Vorschau ist unabhängig.',
    previewError:'Die Vorschau konnte nicht abgespielt werden.', systemHint:'Den Systemton bestimmt das iPhone. Hier lassen sich nur BizBize-Töne vorhören.' },
} as const;

export function NotificationToneSettings({uid,pairId}:{uid:string;pairId:string}) {
  const { language, t } = useTranslation();
  const translated = language === 'tr' || language === 'en' || language === 'de'
    ? copy[language]
    : Object.fromEntries(Object.entries(copy.tr).map(([key, source]) => [key, t(key === 'system' ? 'iPhone sistem sesi' : source)])) as Record<keyof typeof copy.tr, string>;
  const m = { ...translated, ...brandNames, ...instrumentNames[language], ...moodNames[language] };
  const colors=useColors();
  const [selected,setSelected]=useState<ChatPushTone>();
  const [busy,setBusy]=useState(false), [message,setMessage]=useState<'saved'|'off'|'disabled'|'error'|'previewError'>();
  const [activeClip,setActiveClip]=useState<Clip>();
  // A previously selected release-candidate tone is still honored for this device,
  // but only the new original sounds are available as new selections.
  const visibleOptions = selected && !options.includes(selected) ? [...options, selected] : options;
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
    <View accessibilityRole="radiogroup"
      style={{borderWidth:1,borderColor:colors.line,borderRadius:15,overflow:'hidden'}}>
      {visibleOptions.map((tone,index)=>{
        const clip=tone !== 'silent' && tone !== 'system' ? tone : undefined;
        const playing=!!clip&&activeClip===clip&&status.playing;
        const checked=selected===tone;
        return <View key={tone} style={{flexDirection:'row',alignItems:'center',
          backgroundColor:checked ? colors.pale : colors.white,
          borderTopWidth:index===0 ? 0 : 1,borderColor:colors.line}}>
          <Pressable testID={`notification-tone-${tone}`} accessibilityRole="radio"
            accessibilityLabel={m[tone]} accessibilityState={{checked,disabled:busy||!selected}}
            disabled={busy||!selected} onPress={()=>void select(tone)}
            style={{flex:1,minHeight:52,paddingHorizontal:13,paddingVertical:9,
              flexDirection:'row',alignItems:'center',gap:9}}>
            <Text style={[{flex:1,color:colors.ink,fontWeight:checked ? '700' : '500'},
              isArabicScript(m[tone]) && {writingDirection:'rtl',textAlign:'right'}]}>{m[tone]}</Text>
            {checked && <Check size={18} color={colors.pink} />}
          </Pressable>
          {clip && <Pressable testID={`notification-tone-preview-${clip}`} accessibilityRole="button"
            accessibilityLabel={`${playing?m.stop:m.play}: ${m[tone]}`}
            style={{minHeight:48,minWidth:48,alignItems:'center',justifyContent:'center'}} onPress={()=>void preview(clip)}>
            <View pointerEvents="none" style={{width:32,height:32,borderRadius:16,backgroundColor:colors.cream,
              alignItems:'center',justifyContent:'center'}}>
              {playing?<Pause size={16} color={colors.pink}/>:<Play size={16} color={colors.pink}/>}
            </View>
          </Pressable>}
        </View>;
      })}
    </View>
    <Body muted>{m.systemHint}</Body>
    <Body muted>{systemSettings[language]}</Body>
    {!!message && <View accessibilityLiveRegion="polite"><Body muted>{m[message]}</Body></View>}
  </View>;
}
