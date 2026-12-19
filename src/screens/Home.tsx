import { deliveryStage } from '../lib/deliveryPolicy';
import { ChatTaskBoard } from '../components/ChatTaskBoard';
import { taskBoardAuthors, taskBoardSections } from '../lib/taskBoard';
import { taskBoardLabels } from '../i18n/taskBoard';
import { ChatFinder } from '../components/ChatFinder';
import { useStarredChat } from '../components/useStarredChat';
import { finderEligible } from '../lib/chatFinder';
import { ViewOncePhotoRow } from '../components/ViewOncePhotoRow';
import type { ViewOnceSeconds } from '../lib/viewOncePresentation';
import { oncePhotoAvailable, sendOncePhoto } from '../lib/viewOncePhoto';
import { setStringAsync } from 'expo-clipboard';
import { ChatMessageActions } from '../components/ChatMessageActions';
import { useLocallyHiddenMessages } from '../components/useLocallyHiddenMessages';
import { ChatMessageEditor } from '../components/ChatMessageEditor';
import { canDeleteOwnChatMessageForEveryone, canEditOwnChatMessage, chatMutationDeadline, chatMessageDeleted, chatMessageMutationsEnabled, copyableChatText, MESSAGE_COPY_ACTION, MESSAGE_EDIT_ACTION, MESSAGE_DELETE_ACTION, MESSAGE_HIDE_ACTION } from '../lib/chatMessageMutation';
import { ChatWallpaper } from '../components/ChatWallpaper';
import { useChatWallpaper } from '../components/useChatWallpaper';
import { wallpaperScope } from '../lib/chatWallpaper';
import { useAppearance, useColors } from '../components/AppearanceProvider';
import type { ThemeColors } from '../lib/themePreferences';
import { personalStickerScope } from '../lib/personalSticker';
import { PersonalStickers } from '../components/PersonalStickers';
import { useStickerHistory } from '../components/useStickerHistory';
import StickerPanel, { StickerArt } from '../components/ChatSticker';
import { messageSticker, stickerLabel, type ChatSticker } from '../lib/chatStickers';
import { PrivatePhotoPicker, PrivatePhotoView } from '../components/PrivatePhoto';
import { PHOTO_PLACEHOLDER, privatePhotosEnabled, type PrivatePhoto } from '../lib/privatePhoto';
import { call } from '../lib/api';
import { randomUUID } from 'expo-crypto';
import { VOICE_PLACEHOLDER, voiceNotesEnabled } from '../lib/voiceNote';
import { VoiceComposer, VoicePlayButton, useVoicePlayback } from '../components/VoiceNote';
import { PairAvatar, TaskMascot, TaskPeople, TaskProfileBadge } from '../components/PairAvatar';
import { errorSource } from '../i18n/translate';
import { useTranslation } from '../i18n/provider';
import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, Animated, Image, Keyboard, KeyboardAvoidingView, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Map as MapIcon, MessageCircle, BookHeart, Settings as SettingsIcon, LocateFixed, Heart, Send, ListTodo, Sparkles, Check, CheckCheck, MapPin, Search, Star, ArrowDown, Reply, Smile, Keyboard as KeyboardIcon, Mic, X } from 'lucide-react-native';
import { useApp } from '../store';
import { identifyLocation } from '../lib/locationIdentity';
import { requestLocationFocus, resolveLocationFocus, sharedLocationFor } from '../lib/locationFocus';
import { chatDisplayName, profileLabel } from '../lib/chatDisplayName';
import { usePairProfiles } from '../components/PairProfileProvider';
import { useChatStatus, useTypingEmitter, useChatReceipts } from '../components/PairStatus';
import { backendMode, isSparkNotes } from '../lib/firebase';
import SharedMap from '../components/SharedMap';
import { Body, Button, Empty, Heading, IconButton, serif } from '../components/ui';
import { dateLabel, locationState, relativeTime } from '../domain';
import type { LiveLocation, Member, Message } from '../types';
import type { DailyMemoryActions } from '../lib/dailyMemoryTypes';
import DailyMemories from '../features/daily-memories/DailyMemories';
import { loadSparkReplyWindow, watchSparkOpenTasks } from '../lib/sparkNotes';
import { selectPinnedTasks } from '../lib/pinnedTasks';
import { createComposerDismissGesture } from '../lib/chatComposerGesture';
import { canReportChatMessage, MESSAGE_REPORT_ACTION } from '../lib/chatMessageReport';
import { chatQuoteExcerpt, createChatReplyGestureHandlers, MESSAGE_REPLY_ACTION, validChatReplyId } from '../lib/chatReply';
import { taskActions, taskApprovals, taskIsOpen, type TaskAction, type TaskScope } from '../../firebase/functions/src/task-policy';

export default function Home({ tab }: { tab: 'map' | 'chat' | 'album' }) {
  const C = useColors();
  const s = makes(C);

  const { t } = useTranslation();
  const app = useApp();
  const router = useRouter();
  const { top: safeTop } = useSafeAreaInsets();
  const chatStatus = useChatStatus(tab === 'chat');
  const avoidsKeyboard = Platform.OS === 'ios' && tab === 'chat';
  const [keyboardVisible, setKeyboardVisible] = useState(() => Platform.OS === 'ios' && Keyboard.isVisible());
  const [lastKeyboardHeight, setLastKeyboardHeight] = useState<number>();
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const remember = (event: import('react-native').KeyboardEvent) => {
      if (event.endCoordinates.height > 0) setLastKeyboardHeight(event.endCoordinates.height);
    };
    const show = Keyboard.addListener('keyboardWillShow', event => { remember(event); setKeyboardVisible(true); });
    const didShow = Keyboard.addListener('keyboardDidShow', remember);
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); didShow.remove(); hide.remove(); };
  }, []);
  const ownProfile = app.data.members.find(member => member.user_id === app.userId);
  const partnerProfile = app.data.members.find(member => member.couple_id === ownProfile?.couple_id && member.user_id !== app.userId);
  const ownLocation = sharedLocationFor(app.data.locations, ownProfile);
  const partnerLocation = sharedLocationFor(app.data.locations, partnerProfile);
  const mapLocations = [ownLocation, partnerLocation].filter((point): point is LiveLocation => !!point);
  const targetLocations = { own: ownLocation, partner: partnerLocation };
  const mapScope = JSON.stringify([app.preview, app.userId, app.coupleId, partnerProfile?.user_id]);
  const [focusRequest, setFocusRequest] = useState<ReturnType<typeof requestLocationFocus>>();
  const focus = resolveLocationFocus(focusRequest, targetLocations, mapScope);
  if (focusRequest && !focus) setFocusRequest(undefined);
  const focusOn = (side: 'own' | 'partner') => {
    const next = requestLocationFocus(targetLocations, side, mapScope);
    if (next) setFocusRequest(next);
  };
  const pairProfiles = usePairProfiles();
  const mapIdentity = (member: Member | undefined, me: boolean) => identifyLocation(member?.user_id, member?.couple_id,
    app.data.members, app.userId, pairProfiles, t(me ? "Sen" : "Partnerin"), app.preview);

  const setSheet = (_screen: string) => router.push('/settings');
  const setTab = (next: 'map' | 'chat' | 'album') => router.replace(`/${next}`);
  const sharing = mapLocations.length > 0;
  const [, tick] = useState(0);
  useEffect(() => {
    if (tab !== 'map' || !sharing) return;
    const timer = setInterval(() => tick(current => current + 1), 15000);
    return () => clearInterval(timer);
  }, [tab, sharing]);
  const profile = ownProfile && app.data.members.length === 2
        ? <Pressable accessibilityRole="button" accessibilityLabel={t("Profil ve ayarlar")} onPress={() => setSheet('settings')}
          style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><PairAvatar member={ownProfile} size={32} /></Pressable>
        : <IconButton icon={SettingsIcon} label={t("Profil ve ayarlar")} onPress={() => setSheet('settings')} />;
  const notice = <>
    {(app.preview || backendMode === 'emulator' || /bağlantısı yok|^Bağlantı yok|kota/i.test(app.sync)) && <View style={s.modeBar}><View style={[s.tinyDot, { backgroundColor: C.pink }]} /><Text style={s.modeText}>{app.preview ? t("ÖNİZLEME · Örnek kişiler ve konumlar, canlı değil") : backendMode === 'emulator' ? t("FIREBASE EMÜLATÖRÜ · Yerel test · bulut değil") : t(app.sync)}</Text></View>}
    {!!app.error && <Pressable accessibilityRole="button" accessibilityLabel={t("Uyarıyı kapat")} onPress={() => app.setError('')} style={{ paddingHorizontal: 24, paddingVertical: 10, backgroundColor: C.pale }}><Body style={{ color: C.pink }}>{t(app.error)} ×</Body></Pressable>}
  </>;
  // The root SafeAreaView supplies the top inset; keyboard screenY uses window coordinates.
  return <KeyboardAvoidingView style={s.screen} enabled={avoidsKeyboard}
    behavior={avoidsKeyboard ? 'padding' : undefined} keyboardVerticalOffset={avoidsKeyboard ? safeTop : 0}>
    {tab !== 'chat' && <><PageHeader title={tab === 'map' ? t("Konum") : t("Anılar")}
      subtitle={t("İkinize özel alan")} profile={profile} />{notice}</>}
    {tab === 'map' && <View style={{ flex: 1 }}>
      <View style={s.people}>
        <LocationCard identity={mapIdentity(ownProfile, true)} me location={ownLocation} preview={app.preview} onPress={() => setSheet('settings')} />
        <View style={{ width: 1, backgroundColor: C.line, marginVertical: 9 }} />
        <LocationCard identity={mapIdentity(partnerProfile, false)} location={partnerLocation} preview={app.preview}
          onPress={partnerLocation ? () => focusOn('partner') : undefined} />
      </View>
      <View style={s.map}>
        <SharedMap memories={[]} locations={mapLocations} members={app.data.members} userId={app.userId} preview={app.preview} onMemory={() => {}} focus={focus} />
        <Pressable testID="map-focus-partner" accessibilityRole="button" accessibilityState={{ disabled: !partnerLocation }}
          disabled={!partnerLocation} onPress={() => focusOn('partner')}
          style={({ pressed }) => [s.mapLegend, (!partnerLocation || pressed) && { opacity: 0.65 }]}>
          <MapPin size={13} color={C.green} />
          <Text style={{ color: C.ink, fontSize: 11 }}>{app.preview ? t("Örnek konum") : t("Partner konumu")}</Text>
        </Pressable>
        {sharing && <Pressable testID="map-focus-own" accessibilityRole="button" accessibilityLabel={t("Konumuma git")}
          accessibilityState={{ disabled: !ownLocation }} disabled={!ownLocation} onPress={() => focusOn('own')}
          style={({ pressed }) => [s.recenter, (!ownLocation || pressed) && { opacity: 0.65 }]}>
          <LocateFixed size={21} color={C.ink} strokeWidth={1.7} />
        </Pressable>}
      </View>
    </View>}
    {tab === 'chat' && <Chat key={JSON.stringify([app.preview, app.userId, app.coupleId])} keyboardHeight={lastKeyboardHeight} status={chatStatus.label} partnerTyping={chatStatus.typing} profile={profile} notice={notice} />}
    {tab === 'album' && <DailyMemories key={`${app.userId}:${app.coupleId ?? ""}`} pairId={app.coupleId ?? undefined} userId={app.userId} preview={app.preview} members={app.data.members} cloud={app as Partial<DailyMemoryActions>} />}
    {(!avoidsKeyboard || !keyboardVisible) && <View style={s.nav}>{([{ id: 'map', title: t("Konum"), icon: MapIcon }, { id: 'chat', title: t("Sohbet"), icon: MessageCircle }, { id: 'album', title: t("Anılar"), icon: BookHeart }] as const).map(item => <Pressable key={item.id} testID={`home-tab-${item.id}`} accessibilityRole="tab" accessibilityState={{ selected: tab === item.id }} accessibilityLabel={item.title} onPress={() => setTab(item.id)} style={s.navItem}><View style={[s.navIcon, tab === item.id && { backgroundColor: C.action }]}><item.icon size={21} strokeWidth={1.6} color={tab === item.id ? '#FFF' : C.muted} /></View><Text style={{ color: tab === item.id ? C.pink : C.muted, fontSize: 10, fontWeight: tab === item.id ? '600' : '400' }}>{item.title}</Text></Pressable>)}</View>}
  </KeyboardAvoidingView>;
}
function PageHeader({ title, subtitle, profile, tools, chat, chatStatus, partnerAvatar }: {
  title: string; subtitle?: string; profile: React.ReactNode; tools?: React.ReactNode;
  chat?: boolean; chatStatus?: string | null; partnerAvatar?: React.ReactNode;
}) {
  const C = useColors(), s = makes(C);
  return <View style={s.header}>
    {partnerAvatar ?? <View style={s.headerMark}><Heart size={20} color={C.pink} strokeWidth={2} /></View>}
    {chat ? <View style={{flex:1,minWidth:0,justifyContent:'center',gap:1}}>
      <Text testID="chat-partner-name" accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.3}
        style={{color:C.ink,fontSize:17,fontWeight:'700'}}>{title}</Text>
      {!!chatStatus && <Text testID="chat-partner-status" accessibilityLabel={chatStatus}
        numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.84} maxFontSizeMultiplier={1.2}
        style={{color:C.muted,fontSize:12}}>{chatStatus}</Text>}
    </View> : <View style={s.headerTitle}>
      <Heading size={23}>{title}</Heading>
      <Text numberOfLines={1} style={s.headerSubtitle}>{subtitle}</Text>
    </View>}
    {tools}
    {profile}
  </View>;
}
function LocationCard({ identity, me = false, location, preview, onPress }: { identity: ReturnType<typeof identifyLocation>; me?: boolean; location?: LiveLocation; preview: boolean; onPress?: () => void }) {
  const C = useColors();
  const s = makes(C);

  const { t, language } = useTranslation();
  const state = locationState(location);
  return <Pressable accessibilityRole={onPress ? "button" : undefined} disabled={!onPress} onPress={onPress} style={s.personCard}><View style={[s.avatar, { backgroundColor: me ? '#E2EBE5' : C.pale }]}>{identity.jpeg ? <Image accessible={false} source={{uri:identity.jpeg}} style={{width:34,height:34,borderRadius:17}}/>
    : identity.mascot ? <TaskMascot mascot={identity.mascot} size={32}/> : <Text style={{ fontFamily: serif, fontSize: 20, color: me ? C.green : C.pink }}>{me ? t("S") : 'P'}</Text>}<View style={[s.avatarDot, { backgroundColor: preview || state !== 'recent' ? '#B9ABA0' : C.green }]} /></View><View style={{ flex: 1, gap: 5 }}><Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '600', color: C.ink }}>{identity.label} <Text style={{ color: C.muted, fontWeight: '400', fontSize: 10 }}>{preview ? t("· örnek") : state === 'recent' ? t("· güncel") : ''}</Text></Text><Text numberOfLines={2} style={{ fontSize: 9, lineHeight: 13, color: C.muted }}>{preview ? t("Canlı değil · örnek konum") : state === 'off' ? (me ? t("Paylaşımını aç ↗") : t("Konum paylaşılmıyor")) : `${relativeTime(location!.captured_at, undefined, language)}${state === 'stale' ? t(" · eski konum") : ''}`}</Text></View></Pressable>;
}
function Chat({ keyboardHeight, status, partnerTyping, profile, notice }: {
  keyboardHeight?: number; status?: string | null; partnerTyping: boolean; profile: React.ReactNode; notice: React.ReactNode;
}) {
  const {colors:C,background,preference,dark}=useAppearance();
  const s = makes(C);

  const typing = useTypingEmitter();
  const dismissDrag = useMemo(() => {
    const drag = createComposerDismissGesture();
    // Keep the responder mounted through keyboard layout changes. Never arm
    // the touch which opened the keyboard, before iOS's keyboardDidShow.
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: (event) => {
        drag.begin(Platform.OS === 'ios' && Keyboard.isVisible(), event.nativeEvent.touches.length);
        return false;
      },
      onMoveShouldSetPanResponderCapture: (_event, gesture) => drag.shouldCapture(gesture),
      onPanResponderGrant: () => {
        drag.end();
        Keyboard.dismiss();
      },
      onPanResponderEnd: drag.end,
      onPanResponderTerminate: drag.end,
    });
  }, []);
  const { t,language } = useTranslation();
  const taskLabels=taskBoardLabels(language);
  const router = useRouter();
  const app=useApp(), {chatDraft,draftScope}=app;
  const [ephemeralBody,setEphemeralBody]=useState(''), [busy,setBusy]=useState(false);
  const readDraft=useCallback(()=>chatDraft.read(draftScope),[chatDraft,draftScope]);
  const draft=useSyncExternalStore(chatDraft.subscribe,readDraft,readDraft);
  const body=draftScope?draft.text:ephemeralBody;
  const setBody=(text:string)=>{
    if(draftScope) chatDraft.write(draftScope,text);
    else setEphemeralBody(text);
  };
  const scroll=useRef<React.ComponentRef<typeof ScrollView>>(null);
  const atBottom=useRef(true);
  const [showLatest,setShowLatest]=useState(false);
  const [history, setHistory] = useState<{ anchor: string; messages: Message[] }>();
  const [highlighted, setHighlighted] = useState<string>();
  const jumpSequence = useRef(0), pendingJump = useRef<string | undefined>(undefined);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { if (highlightTimer.current) clearTimeout(highlightTimer.current); }, []);
  const focusMessage = useCallback((id: string, y: number) => {
    pendingJump.current = undefined;
    atBottom.current = false;
    setShowLatest(true);
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    setHighlighted(id);
    const sequence = jumpSequence.current;
    const targetList = scroll.current;
    requestAnimationFrame(() => {
      if (jumpSequence.current === sequence && scroll.current === targetList)
        targetList?.scrollTo({y:Math.max(0,y-24),animated:true});
    });
    highlightTimer.current = setTimeout(() => setHighlighted(current => current === id ? undefined : current), 1550);
  }, []);
  const composerInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [editingMessage, setEditingMessage] = useState<{message:Message;pairId:string;author:string}>();
  const [reply, setReply] = useState<{ pairId: string; messageId: string }>();
  const pending = useRef(false), draftVersion = useRef(0), mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const [stickerOpen, setStickerOpen] = useState(false);
  const focusAfterStickers = useRef(false);
  useEffect(() => {
    if (stickerOpen || !focusAfterStickers.current) return;
    // If sticker search owned the keyboard, detach it before transferring focus.
    const frame = requestAnimationFrame(() => {
      focusAfterStickers.current = false;
      composerInput.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [stickerOpen]);
  const dismissStickers = () => {
    if (!composerInput.current?.isFocused()) Keyboard.dismiss();
    setStickerOpen(false);
  };
  const [taskSnapshot, setTaskSnapshot] = useState<Message[]>();
  const [taskBoardOpen,setTaskBoardOpen]=useState(false);
  const [completing, setCompleting] = useState<Record<string, Message>>({});
  const pendingTasks = useRef(new Set<string>());
  const taskOffsets = useRef(new Map<string, number>());
  const conversation = app.coupleId;
  const paired = app.data.members.length === 2;
  const canLoadQuote = !app.preview && isSparkNotes && paired && !!conversation;
  const quoteScope = canLoadQuote ? JSON.stringify([app.userId, conversation]) : undefined;
  const [previousQuoteScope, setPreviousQuoteScope] = useState(quoteScope);
  if (quoteScope !== previousQuoteScope) {
    setPreviousQuoteScope(quoteScope);
    setHistory(undefined);
    setHighlighted(undefined);
    setShowLatest(false);
  }
  useLayoutEffect(() => {
    jumpSequence.current++;
    pendingJump.current = undefined;
    taskOffsets.current.clear();
    atBottom.current = true;
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
  }, [quoteScope]);
  const hiddenMessages = useLocallyHiddenMessages(app.userId,conversation,chatMessageMutationsEnabled && !app.preview && isSparkNotes);
  const chatMessages = useMemo(()=>hiddenMessages.ready ? app.data.messages.filter(message=>!hiddenMessages.hidden.has(message.id)) : [],
    [app.data.messages,hiddenMessages.ready,hiddenMessages.hidden]);
  const [finderPair,setFinderPair]=useState<string>();
  const shownMessages = useMemo(() => history
    ? history.messages.filter(message => !hiddenMessages.hidden.has(message.id))
    : chatMessages, [history, chatMessages, hiddenMessages.hidden]);
  const receipts=useChatReceipts(chatMessages,!finderPair&&!taskBoardOpen&&!history);
  const stars=useStarredChat(wallpaperScope(app.userId,conversation,app.preview));
  const voiceRecording = useRef(false);
  const canSticker = (app.preview || isSparkNotes) && paired && !!conversation;
  const stickerHistory = useStickerHistory(`${app.preview ? 'preview' : app.userId}:${conversation ?? ''}`, Boolean(!app.preview && app.userId && conversation));
  const recordingChanged = useCallback((value: boolean) => { voiceRecording.current = value; }, []);
  const voice = useVoicePlayback(`${app.userId}:${conversation ?? ''}:${paired}`);
  const hasText = body.trim().length > 0;
  const canVoice = voiceNotesEnabled && Platform.OS === 'ios' && isSparkNotes && !app.preview && paired && !!conversation;
  const canPhoto = privatePhotosEnabled && Platform.OS === 'ios' && isSparkNotes && !app.preview && paired && !!conversation;
  const wallpaperUri = useChatWallpaper(wallpaperScope(app.userId,app.coupleId,app.preview));
  const personalScope = canPhoto && app.userId && conversation ? personalStickerScope(app.userId, conversation) : undefined;
  const sendPhoto = async (photo: PrivatePhoto, photoSticker = false, description = '') => {
    if (!canPhoto || !conversation || voiceRecording.current) throw new Error('Pair unavailable');
    const replyId = replySource?.id;
    await call('sendMessage', { id:randomUUID(), kind:'text', body:(!photoSticker && description) || PHOTO_PLACEHOLDER, photo,
      expectedPairId:conversation, ...(photoSticker ? {photo_sticker:true} : {}), ...(replyId ? { reply_to:replyId } : {}) });
    if (mounted.current && replyId) setReply(previous => previous?.pairId === conversation
      && previous.messageId === replyId ? undefined : previous);
  };
  const sendOnce = async (photo: PrivatePhoto, seconds: ViewOnceSeconds) => {
    if (!canPhoto || !conversation || !app.userId || voiceRecording.current || replySource || !oncePhotoAvailable()) throw Error('Unavailable');
    await sendOncePhoto(app.userId, conversation, randomUUID(), photo, seconds);
  };
  const sendVoice = async (bytes: Uint8Array, duration: number) => {
    if (!canVoice || !conversation) throw new Error('Pair unavailable');
    const replyId = replySource?.id;
    await call('sendMessage', { id: randomUUID(), kind: 'text', body: VOICE_PLACEHOLDER,
      voiceBytes: bytes, voiceSeconds: duration, expectedPairId: conversation,
      ...(replyId ? { reply_to: replyId } : {}) });
    if (mounted.current && replyId) setReply(previous => previous?.messageId === replyId ? undefined : previous);
  };
  const messagesById = useMemo(() => new Map([...shownMessages, ...chatMessages].filter(message => message.couple_id === conversation)
    .map(message => [message.id, message])), [chatMessages, shownMessages, conversation]);
  const replySource = reply?.pairId === conversation ? messagesById.get(reply?.messageId ?? '') : undefined;
  const replyAvailable = (isSparkNotes || app.preview) && Boolean(conversation) && paired;
  const chooseReply = useCallback((messageId: string) => {
    const source = messagesById.get(messageId);
    if (!replyAvailable || !conversation || source?.couple_id !== conversation || source.view_once || chatMessageDeleted(source)) return;
    draftVersion.current++;
    setStickerOpen(false);
    setReply({ pairId: conversation, messageId });
    composerInput.current?.focus();
  }, [conversation, messagesById, replyAvailable, setReply, setStickerOpen]);
  useEffect(() => {
    if (!isSparkNotes || app.preview || !conversation || !paired) return;
    return watchSparkOpenTasks(conversation, setTaskSnapshot, () => setTaskSnapshot(undefined));
  }, [app.preview, conversation, paired]);
  const taskSource = taskSnapshot ?? app.data.messages;
  const pins = useMemo(() => selectPinnedTasks(taskSource, Object.values(completing)), [taskSource, completing]);
  const peerMember=paired?app.data.members.find(member=>member.user_id!==app.userId && member.couple_id===conversation):undefined;
  const peer=peerMember?.user_id;
  const { names: profileNames, nickname } = usePairProfiles();
  const peerName = peer ? profileNames[peer] : undefined;
  const taskGroups=useMemo(()=>taskBoardSections(pins,chatMessages,conversation??'',app.userId,peer??''),
    [pins,chatMessages,conversation,app.userId,peer]);
  const openTaskCount=taskGroups.yours.length+taskGroups.waiting.length;
  const openTaskAuthors=useMemo(()=>taskBoardAuthors(taskGroups,app.data.members,conversation??''),
    [taskGroups,app.data.members,conversation]);
  const openTaskAuthorLabel=openTaskAuthors.length?t('Oluşturan:')+' '+openTaskAuthors
    .map(author=>profileLabel(author.id,app.userId,profileNames,nickname,t(author.id===app.userId?'Sen':'Partnerin'))).join(', '):'';
  const { actOnTask, setError, convertTaskToMemory } = app;
  const runTaskAction = useCallback(async (item: Message, action: TaskAction) => {
    if (pendingTasks.current.has(item.id)) return;
    pendingTasks.current.add(item.id);
    setCompleting(current => ({ ...current, [item.id]: item }));
    try {
      await actOnTask(item.id, action);
    } catch (e) {
      if (mounted.current) setError(errorSource(e));
    } finally {
      pendingTasks.current.delete(item.id);
      if (mounted.current) setCompleting(current => {
        const next = { ...current };
        delete next[item.id];
        return next;
      });
    }
  }, [actOnTask, setError]);
  const onTaskAction = useCallback((item: Message, action: TaskAction) => {
    if (action === 'complete') { void runTaskAction(item, action); return; }
    const label = action === 'decline' ? 'Görevi reddet' : 'Görevi geri çek';
    Alert.alert(t(label), t("Görev sohbet geçmişinde kalacak, açık görevlerden kaldırılacak."), [
      { text: t("Vazgeç"), style: 'cancel' },
      { text: t(label), style: 'destructive', onPress: () => void runTaskAction(item, action) },
    ]);
  }, [runTaskAction, t]);
  const onConvertTask = useCallback((item: Message) => {
    if (!convertTaskToMemory || pendingTasks.current.has(item.id)) return;
    Alert.alert(t("Anıya dönüştür"), t("Bu tamamlanan görev Anılar’a eklensin mi?"), [
      { text: t("Şimdi değil"), style: 'cancel' },
      { text: t("Anıya dönüştür"), onPress: () => {
        if (pendingTasks.current.has(item.id)) return;
        pendingTasks.current.add(item.id);
        setCompleting(current => ({ ...current, [item.id]: item }));
        void convertTaskToMemory(item.id).catch(error => {
          if (mounted.current) setError(errorSource(error));
        }).finally(() => {
          pendingTasks.current.delete(item.id);
          if (mounted.current) setCompleting(current => {
            const next = { ...current }; delete next[item.id]; return next;
          });
        });
      } },
    ]);
  }, [convertTaskToMemory, setError, t]);
  const recordVisibility = receipts.onLayout;
  const measureTask = useCallback((id: string, y: number, height: number) => {
    taskOffsets.current.set(id, y);
    if (!history) recordVisibility(id, y, height);
    if (pendingJump.current === id) focusMessage(id, y);
  }, [focusMessage, history, recordVisibility]);
  const report = useCallback((id: string) => router.push({ pathname: '/report', params: { kind: 'message', id } }), [router]);
  const reportsAvailable = !app.preview && Boolean(app.coupleId);
  const canMutateMessage = chatMessageMutationsEnabled && !app.preview && isSparkNotes && paired && !!conversation;
  const viewerId = app.userId, hideLocal = hiddenMessages.hide;
  const selectEditMessage = useCallback((item: Message) => {
    if (!canMutateMessage || !conversation || item.couple_id !== conversation || !canEditOwnChatMessage(item,viewerId)) return;
    Keyboard.dismiss();
    setEditingMessage({message:item,pairId:conversation,author:viewerId});
  }, [canMutateMessage,conversation,viewerId,setEditingMessage]);
  const requestHideMessage = useCallback((item:Message)=>{
    if (!canMutateMessage || !conversation || item.couple_id!==conversation || item.kind!=='text') return;
    Alert.alert(t("Mesajı yalnızca bu cihazdan gizle?"),undefined,[
      {text:t("Vazgeç"),style:'cancel'},
      {text:t("Benden sil"),style:'destructive',onPress:()=>{
        void hideLocal(item.id).catch(error=>{
          if (mounted.current) setError(errorSource(error,'Mesaj silinemedi.'));
        });
      }},
    ]);
  },[canMutateMessage,conversation,hideLocal,setError,t]);
  const requestDeleteMessage = useCallback((item:Message) => {
    if (!canMutateMessage || !conversation || item.couple_id !== conversation || !canDeleteOwnChatMessageForEveryone(item,viewerId)) return;
    Alert.alert(t("Mesajı herkes için sil?"), undefined, [
      { text:t("Vazgeç"), style:'cancel' },
      { text:t("Herkesten sil"), style:'destructive', onPress:()=> {
        void call('deleteChatMessage',{id:item.id,expectedPairId:conversation}).catch(error=>{
          if (mounted.current) setError(errorSource(error,'Mesaj silinemedi.'));
        });
      }},
    ]);
  }, [canMutateMessage,conversation,viewerId,setError,t]);
  const toggleStar=stars.toggle;
  const starMessage=useCallback((id:string)=>{
    const item=messagesById.get(id);
    if(item&&finderEligible(item)) void toggleStar(id).catch(()=>{
      if(mounted.current)setError(t('Yıldız kaydedilemedi.'));
    });
  },[messagesById,toggleStar,setError,t]);
  const shownById = useMemo(() => new Map(shownMessages.map(message => [message.id, message])), [shownMessages]);
  const jumpToMessage=useCallback((id:string)=>{
    const sequence = ++jumpSequence.current;
    pendingJump.current=undefined;
    if (!validChatReplyId(id) || hiddenMessages.hidden.has(id)) return;
    const rendered = shownById.get(id);
    if (rendered?.view_once) return;
    setFinderPair(undefined);
    if (rendered) {
      const y=taskOffsets.current.get(id);
      if (y!==undefined) focusMessage(id,y);
      else pendingJump.current=id;
      return;
    }
    if (!canLoadQuote || !conversation) return;
    void loadSparkReplyWindow(viewerId,conversation,id).then(messages => {
      if (!mounted.current || jumpSequence.current !== sequence) return;
      if (!messages.some(message=>message.id===id)) {
        setError(t('Orijinal mesaj burada görüntülenemiyor.'));
        return;
      }
      atBottom.current=false;
      taskOffsets.current.clear();
      pendingJump.current=id;
      setShowLatest(true);
      setHistory({anchor:id,messages});
    }).catch(() => {
      if (mounted.current && jumpSequence.current === sequence) setError(t('Orijinal mesaj burada görüntülenemiyor.'));
    });
  },[canLoadQuote,conversation,focusMessage,hiddenMessages.hidden,setError,shownById,t,viewerId]);
  const jumpToLatest=()=>{
    jumpSequence.current++;
    pendingJump.current=undefined;
    if (reply && history && !chatMessages.some(message=>message.id===reply.messageId)) setReply(undefined);
    setHighlighted(undefined);
    atBottom.current=true;
    setShowLatest(false);
    if (history) { taskOffsets.current.clear(); setHistory(undefined); }
    else scroll.current?.scrollToEnd({animated:true});
  };
  const rows = useMemo(() => shownMessages.map(message => <ChatRow key={message.id}
    {...message} taskMembers={message.kind === 'task' ? app.data.members : undefined} viewer={app.userId} canReport={reportsAvailable}
    canReply={replyAvailable && !chatMessageDeleted(message) && validChatReplyId(message.id)} onReply={chooseReply}
    canMutate={canMutateMessage && message.couple_id === conversation} onEdit={selectEditMessage} onDelete={requestDeleteMessage} onHide={requestHideMessage}
    starred={stars.ids.has(message.id)} canStar={stars.ready && finderEligible(message) && message.couple_id===conversation} onStar={starMessage}
    readByPartner={message.author_id === app.userId && ((app.preview && message.id === 'demo-msg-2') || message.id === receipts.outgoingId || receipts.outgoingHistory?.includes(message.id) === true)}
    highlighted={highlighted===message.id} onJump={jumpToMessage}
    canJumpQuote={Boolean(!chatMessageDeleted(message) && validChatReplyId(message.reply_to) &&
      !hiddenMessages.hidden.has(message.reply_to) && !(shownById.get(message.reply_to) ?? messagesById.get(message.reply_to))?.view_once &&
      (shownById.has(message.reply_to) || canLoadQuote))}
    quotedBody={message.reply_to ? (() => {
      const target=shownById.get(message.reply_to) ?? messagesById.get(message.reply_to);
      return target && !target.view_once ? chatMessageDeleted(target) ? t("Bu mesaj silindi") : target.body : undefined;
    })() : undefined}
    photoControl={message.view_once === true
      ? canPhoto && message.couple_id === conversation ? <ViewOncePhotoRow key={app.userId+':'+conversation+':'+message.id}
        id={message.id} pairId={message.couple_id} viewer={app.userId} sender={message.author_id}
        openedAt={message.view_once_opened_at} expiresAt={message.view_once_expires_at} expired={message.view_once_expired}/> : undefined
      : canPhoto && message.couple_id === conversation && message.photo_bytes ? <PrivatePhotoView inChat photo={message} sticker={message.photo_sticker === true} /> : undefined}
    voiceControl={canVoice && message.voice_bytes && message.voice_seconds ? <VoicePlayButton
      message={message} avatar={<VoiceMessageAvatar members={app.data.members} authorId={message.author_id} />}
      playing={voice.playing === message.id} position={voice.positionFor(message.id)} onSeek={seconds=>voice.seek(message.id,seconds)}
      onPress={() => { if (voiceRecording.current) return; void voice.play(message).catch(() => Alert.alert(t('Sesli mesaj oynatılamadı.'))); }} /> : undefined}
    onMeasure={measureTask} onReport={report} />),
  [shownMessages, highlighted, shownById, canLoadQuote, hiddenMessages.hidden, app.data.members, app.preview, reportsAvailable, replyAvailable, chooseReply, messagesById, app.userId, measureTask, report, canVoice, voice, t, receipts.outgoingId, receipts.outgoingHistory, canPhoto, conversation, canMutateMessage, selectEditMessage, requestDeleteMessage, requestHideMessage, starMessage, stars.ids, stars.ready, jumpToMessage]);
  const sendSticker = async (sticker: ChatSticker) => {
    if (!canSticker || !conversation || pending.current || voiceRecording.current) return;
    typing.stop();
    pending.current = true;
    setBusy(true);
    const sentVersion = draftVersion.current;
    try {
      if (reply && reply.pairId === conversation && (!replySource || chatMessageDeleted(replySource))) throw new Error('Yanıtlanan mesaj artık kullanılamıyor.');
      atBottom.current = true;
      await app.send('', null, replySource?.id, sticker.id);
      if (!mounted.current) return;
      stickerHistory.record(sticker.id);
      if (draftVersion.current === sentVersion && !body.trim()) setReply(undefined);
      scroll.current?.scrollToEnd({ animated: true });
    } catch (error) {
      if (mounted.current) Alert.alert(t('Sticker gönderilemedi.'), t(errorSource(error, 'Mesaj gönderilemedi.')));
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const toggleStickers = () => {
    if (stickerOpen) { focusAfterStickers.current = true; setStickerOpen(false); }
    else { focusAfterStickers.current = false; typing.stop(); Keyboard.dismiss(); setStickerOpen(true); }
  };
  const send = async () => {
    if (pending.current || !body.trim()) return;
    typing.stop();
    pending.current = true;
    setBusy(true);
    const sentVersion = draftVersion.current;
    try {
      atBottom.current = true;
      if (reply && reply.pairId === conversation && (!replySource || chatMessageDeleted(replySource))) throw new Error('Yanıtlanan mesaj artık kullanılamıyor.');
      await app.send(body, null, replySource?.id);
      if (draftScope) chatDraft.clearSent(draftScope,draft);
      if (!mounted.current) return;
      if (draftVersion.current === sentVersion) {
        if(!draftScope) setBody('');
        setReply(undefined);
      }
      scroll.current?.scrollToEnd({ animated: true });
    } catch (e) {
      if (mounted.current) app.setError(errorSource(e, 'Mesaj gönderilemedi.'));
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const submitTask = async (text: string, scope: TaskScope) => {
    if (!peer || pending.current || voiceRecording.current) throw Error('Pair unavailable');
    pending.current = true;
    setBusy(true);
    try {
      await app.send(text, scope);
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const showTypingBubble = partnerTyping && !finderPair && !taskBoardOpen && !showLatest;
  return <>
    <PageHeader title={chatDisplayName(nickname, peerName, t("Sohbet"))} chat chatStatus={status} profile={profile}
      partnerAvatar={peerMember ? <PairAvatar member={peerMember} size={42}/> : undefined}
      tools={conversation ? <>
        {peer && <Pressable testID="chat-task-board-open" accessibilityRole="button"
          accessibilityLabel={taskLabels.title+(openTaskCount?' · '+taskLabels.count(openTaskCount):'')+(openTaskAuthorLabel?' · '+openTaskAuthorLabel:'')}
          accessibilityState={{expanded:taskBoardOpen}} style={[s.headerTool,openTaskCount>0&&s.headerTaskActive]}
          onPress={()=>{Keyboard.dismiss();setStickerOpen(false);typing.stop();setTaskBoardOpen(true);}}>
          <ListTodo size={19} color={C.pink}/>
          {openTaskCount>0 && <View style={s.chatToolBadge} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {openTaskAuthors.length?openTaskAuthors.map(author=>{
              const member=app.data.members.find(person=>person.user_id===author.id&&person.couple_id===conversation);
              return member?<TaskProfileBadge key={author.id} member={member} size={19} sign="notice"/>
                :<TaskMascot key={author.id} mascot={author.mascot} size={19} sign="notice"/>;
            })
              :<Sparkles size={10} color={C.pink}/>}
            <Text style={s.chatToolBadgeText} numberOfLines={1} maxFontSizeMultiplier={1.25}>{openTaskCount>99?'99+':openTaskCount}</Text>
          </View>}
        </Pressable>}
        <Pressable testID="chat-finder-open" accessibilityRole="button" accessibilityLabel={t('Sohbette ara')}
          onPress={()=>{Keyboard.dismiss();setStickerOpen(false);typing.stop();setFinderPair(conversation);}} style={s.headerTool}>
          <Search size={20} color={C.pink}/>
        </Pressable>
      </> : undefined}
    />
    {notice}
    <View style={[s.screen, s.chatWidth, {backgroundColor:background[0]}]}>
    <ChatWallpaper id={preference.background} dark={dark} accent={background[1]} uri={wallpaperUri}/>
    {finderPair && finderPair===conversation && <ChatFinder messages={chatMessages} pair={finderPair} starred={stars.ids}
      onJump={jumpToMessage} onClose={()=>setFinderPair(undefined)}/>}
    {taskBoardOpen&&peer&&<ChatTaskBoard groups={taskGroups} members={app.data.members} viewer={app.userId} peer={peer}
      loaded={messagesById} close={()=>setTaskBoardOpen(false)} onCreate={submitTask}
      onJump={id=>{setTaskBoardOpen(false);jumpToMessage(id);}}
      actions={item=><>
        <TaskActionButtons message={item} uid={app.userId} busy={!!completing[item.id]} onAction={onTaskAction}/>
        {item.completed_at&&(item.memory_id?<Text style={s.taskScopeHint}>{t("Anıya dönüştürüldü")}</Text>:
          convertTaskToMemory&&<Button title={t("Anıya dönüştür")} icon={BookHeart} secondary busy={!!completing[item.id]}
            onPress={()=>onConvertTask(item)} />)}
      </>}/>}
    <View style={{flex:1}}>
    <ScrollView key={history?.anchor ?? 'latest'} ref={scroll} onLayout={event => { if (!history) receipts.resize(event.nativeEvent.layout.height); }}
      onContentSizeChange={(_width, height) => {
        if (history) return;
        receipts.contentChanged(height);
        if (atBottom.current) scroll.current?.scrollToEnd({ animated: false });
      }}
      onScroll={({ nativeEvent }) => { const { contentOffset, layoutMeasurement, contentSize } = nativeEvent; const distance=contentSize.height-layoutMeasurement.height-contentOffset.y;
        const next=atBottom.current ? distance<130 : distance<65;
        if(!history&&next!==atBottom.current){atBottom.current=next;setShowLatest(!next);}
        if (!history) receipts.scrolling(contentOffset.y, layoutMeasurement.height); }}
      scrollEventThrottle={32} keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'} alwaysBounceVertical={Platform.OS === 'ios' ? true : undefined} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: showTypingBubble ? 36 : 14, gap: 8, flexGrow: 1 }}>
    {hiddenMessages.ready && chatMessages.length === 0 && <Empty title={t("İlk merhabayı sen söyle")} text={t("Bir mesaj gönder veya birlikte yapacağınız küçük bir görev paylaş.")} icon={MessageCircle} />}
    {rows}
  </ScrollView>
    {showTypingBubble && <View testID="chat-typing-bubble" style={s.typingBubble} pointerEvents="none"
      accessible accessibilityLiveRegion="polite" accessibilityLabel={t("Yazıyor…")}>
      {[0,1,2].map(dot => <View key={dot} style={s.typingDot} />)}
    </View>}
    {(history || showLatest) && chatMessages.length>0 && <Pressable testID="chat-jump-latest" accessibilityRole="button"
      accessibilityLabel={t('Son mesaja git')} onPress={jumpToLatest} style={s.jumpLatest}>
      <ArrowDown size={19} color={C.pink}/>
    </Pressable>}
    </View>
    <View testID="chat-composer" collapsable={false} style={s.composer} {...(!stickerOpen ? dismissDrag.panHandlers : {})}>
      {reply && reply.pairId === conversation && <View testID="chat-reply-preview" style={s.replyPreview}>
        <View style={s.replyPreviewContent}>
          <Text style={s.replyLabel}>{t("Yanıtlanan mesaj")}</Text>
          <Text style={s.replyText} numberOfLines={2}>{replySource
            ? (chatMessageDeleted(replySource) ? t("Bu mesaj silindi") : chatQuoteExcerpt(replySource.body)) : t("Yanıtlanan mesaj artık kullanılamıyor.")}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t("Yanıtı kaldır")} style={s.pinCount}
          onPress={() => { draftVersion.current++; setReply(undefined); }}><X size={16} color={C.pink} /></Pressable>
      </View>}
      <View style={s.composerRow}>
        {canPhoto && <PrivatePhotoPicker camera key={`photo:${app.userId}:${conversation}`} disabled={busy}
          showViewOnce={!replySource} onSelect={(p,description)=>sendPhoto(p,false,description)} onSelectOnce={!replySource && oncePhotoAvailable() ? sendOnce : undefined} />}
        <View style={s.messageField}>
          <TextInput ref={composerInput} testID="chat-compose-input" accessibilityLabel={t("Mesaj")}
            style={s.messageInput} placeholder={t("İçinden geçen bir şey…")} placeholderTextColor={C.muted}
            value={body} onFocus={() => setStickerOpen(false)} maxLength={2000} onBlur={typing.stop} onChangeText={value => { draftVersion.current++; setBody(value); typing.note(Boolean(value.trim())); }} multiline />
          {canSticker && <Pressable testID="chat-sticker-toggle" accessibilityRole="button"
            accessibilityLabel={t(stickerOpen ? "Klavyeyi aç" : "Sticker’ları aç")} accessibilityState={{ expanded: stickerOpen }}
            onPress={toggleStickers} style={s.taskToggle}>
            {stickerOpen ? <KeyboardIcon size={22} color={C.pink} /> : <Smile size={22} color={C.pink} />}
          </Pressable>}
        </View>
        {canVoice && <VoiceComposer compact hideIdle={hasText} key={`${app.userId}:${conversation}`}
          send={sendVoice} stopPlayback={voice.stop} recordingChanged={recordingChanged} />}
        {app.preview && !hasText && <Pressable testID="chat-voice-preview" accessibilityRole="button"
          accessibilityLabel={t('Ses kaydet')} style={s.send}
          onPress={() => Alert.alert(t('Ses kaydet'), t('Önizlemede sesli mesaj gönderilmez.'))}>
          <Mic size={20} color="#fff" />
        </Pressable>}
        {(hasText || (!canVoice && !app.preview)) && <Pressable testID="chat-send" accessibilityRole="button" accessibilityLabel={t("Gönder")}
          accessibilityState={{ disabled: busy || !hasText, busy }} disabled={busy || !hasText}
          onPress={() => void send()} style={[s.send, (busy || !hasText) && { opacity: .4 }]}>
          <Send size={18} color="#fff" strokeWidth={1.6} />
        </Pressable>}
      </View>
      {canSticker && stickerOpen && <StickerPanel recent={stickerHistory.recent} busy={busy} keyboardHeight={keyboardHeight} onDismiss={dismissStickers} onPick={sticker => void sendSticker(sticker)} personal={personalScope ? ({recentOnly,query,createRequest}) => <PersonalStickers key={personalScope + (recentOnly ? '-recent' : '-mine')} scope={personalScope} busy={busy} recentOnly={recentOnly} query={query} createRequest={createRequest} onSend={image => sendPhoto(image, true)} /> : undefined} />}
      {editingMessage && canMutateMessage && editingMessage.pairId === conversation && editingMessage.author === app.userId
        && messagesById.has(editingMessage.message.id) && !chatMessageDeleted(messagesById.get(editingMessage.message.id)!)
        && <ChatMessageEditor key={editingMessage.message.id} body={editingMessage.message.body}
          cancel={()=>setEditingMessage(undefined)}
          save={async next=>{ await call('editChatMessage',{id:editingMessage.message.id,expectedPairId:editingMessage.pairId,body:next}); }} /> }
  </View></View></>;
}
function VoiceMessageAvatar({members,authorId}:{members:readonly Member[]; authorId:string}) {
  const sender = members.find(member => member.user_id === authorId);
  return sender ? <PairAvatar member={sender} size={30}/> : null;
}

type ChatRowProps = Message & {
  viewer: string; taskMembers?: readonly Member[]; canReport: boolean; canReply: boolean; quotedBody?: string; voiceControl?: React.ReactNode; photoControl?: React.ReactNode;
  onMeasure: (id: string, y: number, height: number) => void;
  readByPartner: boolean; starred:boolean; canStar:boolean; onStar:(id:string)=>void;
  onReport: (id: string) => void;
  canMutate: boolean; onEdit: (message:Message) => void; onDelete: (message:Message) => void; onHide: (message:Message) => void;
  onReply: (id: string) => void;
  onJump:(id:string)=>void; canJumpQuote:boolean; highlighted:boolean;
};

function TaskActionButtons({ message, uid, busy, onAction }: {
  message: Message; uid: string; busy: boolean; onAction: (task: Message, action: TaskAction) => void;
}) {
  const C = useColors();
  const s = makes(C);

  const { t } = useTranslation();
  const actions = taskActions(message, uid);
  const shared = message.task_scope === 'shared' && taskIsOpen(message);
  const approvals = shared ? taskApprovals(message) : [];
  if (!actions.length && !shared) return null;
  return <View style={s.taskActions}>
    {shared && <Text style={s.taskScopeHint}>{approvals.includes(uid) ? t("Onayladın · Partnerin bekleniyor")
      : approvals.length ? t("Partnerin onayladı · Senin onayın bekleniyor") : t("0/2 onay")}</Text>}
    {actions.map(action => (
    <Button key={action} title={t(action === 'complete' ? (shared ? "Görevi onayla" : "Tamamladım") : action === 'decline' ? "Görevi reddet" : "Görevi geri çek")}
      secondary disabled={busy} busy={busy && action === actions[0]} onPress={() => onAction(message, action)} />
  ))}</View>;
}

// Scalar message props keep unaffected rows stable even if Firestore re-creates the snapshot objects.
const ChatRow = memo(function ChatRow({
  viewer, taskMembers, canReport, canReply, readByPartner, quotedBody, voiceControl, photoControl, onMeasure, onReport, onReply, canMutate, onEdit, onDelete, onHide, starred, canStar, onStar, onJump, canJumpQuote, highlighted, ...message
}: ChatRowProps) {
  const C = useColors();
  const s = makes(C);

  const { t, language, locale } = useTranslation();
  const removed = chatMessageDeleted(message);
  const isTask = message.kind === 'task';
  const sticker = messageSticker(message);
  const stage = deliveryStage(message, viewer, readByPartner);
  const me = message.author_id === viewer;
  const eventDate = message.created_at;
  const stamp = `${dateLabel(eventDate, language)} · ${new Date(eventDate).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`;
  const reportable = !removed && canReportChatMessage(canReport, viewer, message.author_id, message.id);
  const hideable = canMutate && message.kind === 'text';
  const [messageMenu,setMessageMenu] = useState(false);
  const [mutationWindowElapsed,setMutationWindowElapsed] = useState(false);
  const deadline = chatMutationDeadline(message);
  const deletable = !mutationWindowElapsed && canMutate && canDeleteOwnChatMessageForEveryone(message,viewer);
  const editable = deletable && canEditOwnChatMessage(message,viewer);
  useEffect(() => {
    if (!messageMenu || !deletable) return;
    const wait = Math.max(0, deadline - Date.now() + 1);
    const timer = setTimeout(() => setMutationWindowElapsed(true),wait);
    return () => clearTimeout(timer);
  },[messageMenu,deletable,deadline]);
  const confirmReport = () => {
    if (!reportable) return;
    Alert.alert(t("Mesajı bildir"), t("Bu mesajı bildirmek ister misin?"), [
      { text: t("Vazgeç"), style: 'cancel' },
      { text: t("Mesajı bildir"), onPress: () => onReport(message.id) },
    ]);
  };
  const copyText = copyableChatText(message);
  const copy = () => {
    if (copyText !== undefined) void setStringAsync(copyText).catch(()=>{});
  };
  const openMessageMenu = () => { setMutationWindowElapsed(false); setMessageMenu(true); };
  const messageId = message.id;
  const jumpQuote=()=>{if(canJumpQuote&&message.reply_to)onJump(message.reply_to);};
  const [replyOffset] = useState(() => new Animated.Value(0));
  const dragReply = () => onReply(messageId);
  const moveReply = (distance: number) => {
    if (distance > 0) replyOffset.setValue(distance);
    else Animated.timing(replyOffset, { toValue: 0, duration: 135, useNativeDriver: true }).start();
  };
  const replyDrag = PanResponder.create(createChatReplyGestureHandlers(dragReply, moveReply));
  const replyOpacity = useMemo(() => replyOffset.interpolate({ inputRange: [0, 12, 36], outputRange: [0, 0, 1], extrapolate: 'clamp' }), [replyOffset]);
  const bubbleText = removed ? <Body muted style={{fontStyle:'italic'}}>{t("Bu mesaj silindi")}</Body> : <>
    {isTask && <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginBottom: 9 }}>
      {message.completed_at ? <Check size={14} color={C.green} /> : <ListTodo size={14} color={C.pink} />}
      <Text style={{ color: message.completed_at ? C.green : C.pink, letterSpacing: 1, fontSize: 9, fontWeight: '600' }}>
        {t(message.completed_at ? "TAMAMLANDI" : message.task_resolution === 'declined' ? "Reddedildi"
          : message.task_resolution === 'withdrawn' ? "Geri çekildi" : message.task_scope === 'shared' ? "Ortak görev"
            : me ? "Partnerine görev" : "Sana atanan görev")}
      </Text>
    </View>}
    {sticker ? <StickerArt sticker={sticker} size={128} label={stickerLabel(sticker,language)} /> : <Body>{message.voice_bytes ? t("Sesli mesaj") : message.photo_sticker ? 'Sticker' : message.photo_bytes ? t("Fotoğraf") : message.body}</Body>}
  </>;
  return <View onLayout={event => {
    const { y, height } = event.nativeEvent.layout;
    onMeasure(message.id, y, height);
  }}
    style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: '88%', gap: 5 }}>
    <View {...(canReply ? replyDrag.panHandlers : {})} collapsable={false}>
      {canReply && <Animated.View pointerEvents="none" accessible={false} style={[s.swipeReplyIcon, { opacity: replyOpacity }]}>
        <Reply size={18} color={C.pink} />
      </Animated.View>}
      <Animated.View style={[s.bubble, canReply && { transform: [{ translateX: replyOffset }] }, { backgroundColor: sticker ? 'transparent' : me ? C.pale : C.white, borderColor: sticker ? 'transparent' : C.line, borderBottomRightRadius: me ? 5 : 19, borderBottomLeftRadius: me ? 19 : 5 }, highlighted && {borderColor:C.pink,borderWidth:2}]}>
      {!removed && message.reply_to && <Pressable testID={`chat-reply-quote-${message.id}`}
        accessibilityRole={canJumpQuote ? 'button' : undefined} accessibilityLabel={canJumpQuote ? t('Alıntılanan mesaja git') : undefined}
        accessibilityHint={canJumpQuote && quotedBody ? chatQuoteExcerpt(quotedBody) : undefined}
        disabled={!canJumpQuote} onPress={jumpQuote} onLongPress={openMessageMenu}
        style={({pressed})=>[s.replyQuoteTouch, pressed && {opacity:0.68}]}>
        <View style={s.replyQuote}>
          <Text style={s.replyLabel}>{t("Yanıtlanan mesaj")}</Text>
          <Text style={s.replyText} numberOfLines={2}>{quotedBody ? chatQuoteExcerpt(quotedBody) : t("Orijinal mesaj burada görüntülenemiyor.")}</Text>
        </View>
      </Pressable>}
      {reportable || canReply || deletable || editable || hideable || canStar || canJumpQuote || copyText !== undefined
        ? <Pressable style={s.bubbleText} onLongPress={openMessageMenu} delayLongPress={450}
          accessible accessibilityRole="text" accessibilityLabel={sticker ? stickerLabel(sticker,language) : undefined}
          accessibilityActions={[
            ...(canJumpQuote ? [{name:'jump-quote',label:t('Alıntılanan mesaja git')}] : []),
            ...(canStar ? [{name:'star',label:t(starred?'Yıldızı kaldır':'Yıldızla')}] : []),
            ...(canReply ? [{ name: MESSAGE_REPLY_ACTION, label: t("Yanıtla") }] : []),
            ...(copyText !== undefined ? [{name:MESSAGE_COPY_ACTION,label:t("Kopyala")}] : []),
            ...(editable ? [{name:MESSAGE_EDIT_ACTION,label:t("Mesajı düzenle")}] : []),
            ...(deletable ? [{name:MESSAGE_DELETE_ACTION,label:t("Herkesten sil")}] : []),
            ...(hideable ? [{name:MESSAGE_HIDE_ACTION,label:t("Benden sil")}] : []),
            ...(reportable ? [{ name: MESSAGE_REPORT_ACTION, label: t("Mesajı bildir") }] : []),
          ]}
          onAccessibilityAction={event => {
            if (event.nativeEvent.actionName === 'star' && canStar) onStar(messageId);
            else if (event.nativeEvent.actionName === 'jump-quote') jumpQuote();
            else if (event.nativeEvent.actionName === MESSAGE_COPY_ACTION) copy();
            else if (event.nativeEvent.actionName === MESSAGE_REPORT_ACTION) confirmReport();
            else if (event.nativeEvent.actionName === MESSAGE_EDIT_ACTION && editable) onEdit(message);
            else if (event.nativeEvent.actionName === MESSAGE_DELETE_ACTION && deletable) onDelete(message);
            else if (event.nativeEvent.actionName === MESSAGE_HIDE_ACTION && hideable) onHide(message);
            else if (event.nativeEvent.actionName === MESSAGE_REPLY_ACTION && canReply) onReply(messageId);
          }}>{bubbleText}</Pressable>
        : <View style={s.bubbleText}>{bubbleText}</View>}
      {!removed && voiceControl}
      {!removed && photoControl}
      {!removed && message.photo_bytes && !message.photo_sticker && !message.view_once &&
        message.body !== PHOTO_PLACEHOLDER && <View style={s.bubbleText}><Body>{message.body}</Body></View>}
      {isTask && <View style={s.bubbleTaskActions}>
      {taskMembers && <TaskPeople task={message} members={taskMembers} viewer={viewer} />}
      {!!message.completed_at && !message.task_resolution && !!message.memory_id &&
        <Text style={s.taskScopeHint}>{t("Anıya dönüştürüldü")}</Text>}
      </View>}
      </Animated.View>
    </View>
    {messageMenu && <ChatMessageActions close={()=>setMessageMenu(false)} entries={[
      ...(canReply ? [{label:t("Yanıtla"),go:()=>onReply(message.id)}] : []),
      ...(canJumpQuote ? [{label:t('Alıntılanan mesaja git'),go:jumpQuote}] : []),
      ...(canStar ? [{label:t(starred?'Yıldızı kaldır':'Yıldızla'),go:()=>onStar(messageId)}] : []),
      ...(copyText !== undefined ? [{label:t("Kopyala"),go:copy}] : []),
      ...(editable ? [{label:t("Mesajı düzenle"),go:()=>onEdit(message)}] : []),
      ...(hideable ? [{label:t("Benden sil"),go:()=>onHide(message)}] : []),
      ...(deletable ? [{label:t("Herkesten sil"),go:()=>onDelete(message),destructive:true}] : []),
      ...(reportable ? [{label:t("Mesajı bildir"),go:confirmReport}] : []),
    ]} />}
    {!removed && starred && <Star accessibilityLabel={t('Yıldızlı')} accessible size={11} fill={C.pink} color={C.pink} style={{alignSelf:me?'flex-end':'flex-start'}}/>}
    <View style={{flexDirection:'row',alignItems:'center',alignSelf:me?'flex-end':'flex-start',gap:3}}>
      <Text style={{color:C.muted,fontSize:9}}>{stamp}{!removed && message.edited_at ? ' · ' + t("Düzenlendi") : ''}</Text>
      {!removed && stage && <View testID={`chat-${stage}-receipt`} accessible
        accessibilityLabel={t(stage === 'read' ? 'Okundu' : stage === 'delivered' ? 'Ulaştı' : 'İletildi')}>
        {stage === 'sent' ? <Check size={14} color={C.muted} strokeWidth={2.4}/>
          : <CheckCheck size={14} color={stage === 'read' ? '#1587DC' : C.muted} strokeWidth={2.4}/>}
      </View>}
    </View>
  </View>;
});
const makes = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.cream },
  typingBubble: { position: 'absolute', bottom: 5, left: 16, minHeight: 26, flexDirection: 'row',
    alignItems: 'center', gap: 3, paddingHorizontal: 9, borderRadius: 13, borderBottomLeftRadius: 4,
    backgroundColor: C.white, borderColor: C.line, borderWidth: StyleSheet.hairlineWidth },
  typingDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.muted },
  chatWidth: { width: '100%', maxWidth: 840, alignSelf: 'center' },
  jumpLatest: { position:'absolute', right:16, bottom:12, width:44, height:44, borderRadius:22, borderWidth:1, borderColor:C.line, backgroundColor:C.white, alignItems:'center', justifyContent:'center' },
  swipeReplyIcon: { position: 'absolute', left: 8, top: 10 },
  replyPreview: { backgroundColor: C.cream, borderLeftWidth: 3, borderLeftColor: C.pink, borderRadius: 8,
    marginBottom: 7, flexDirection: 'row', alignItems: 'center' },
  replyPreviewContent: { flex: 1, paddingHorizontal: 9, paddingVertical: 5 },
  replyQuoteTouch: {minHeight:44,justifyContent:'center',marginHorizontal:12,marginTop:8},
  replyQuote: { borderLeftWidth: 2, borderLeftColor: C.pink, paddingLeft: 7 },
  replyLabel: { color: C.pink, fontSize: 11, fontWeight: '600' },
  replyText: { color: C.muted, fontSize: 12 },
  composerRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  messageField: { flex:1,minWidth:0,minHeight:44,flexDirection:'row',alignItems:'center',backgroundColor:C.cream,borderRadius:22,borderWidth:StyleSheet.hairlineWidth,borderColor:C.line },
  taskScopeHint: { width: '100%', fontSize: 11, color: C.muted },
  taskActions: { marginTop: 8, gap: 6 },
  pinCount: { flexShrink: 0, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 5, paddingHorizontal: 12 },
  headerTool: { minWidth:44,height:44,flexShrink:0,alignItems:'center',justifyContent:'center' },
  headerTaskActive: { minWidth:57 },
  chatToolBadge: { flexDirection:'row',alignItems:'center',gap:2 },
  chatToolBadgeText: { color:C.ink,fontSize:11,fontWeight:'700' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 9, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line, backgroundColor: C.white }, headerMark: { width: 42, height: 42, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.pale }, headerTitle: { flex: 1, gap: 2 }, headerSubtitle: { color: C.muted, fontSize: 12 }, modeBar: { marginHorizontal: 12, marginTop: 6, borderRadius: 8, backgroundColor: C.pale, paddingVertical: 7, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }, modeText: { flex: 1, fontSize: 11, color: C.muted }, tinyDot: { width: 5, height: 5, borderRadius: 4 }, people: { flexDirection: 'row', paddingHorizontal: 23, paddingVertical: 13, gap: 14 }, personCard: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 }, avatar: { width: 37, height: 37, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, avatarDot: { width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: C.cream, position: 'absolute', right: -1, bottom: 1 }, map: { flex: 1, minHeight: 190, position: 'relative', backgroundColor: '#EBEDE2', marginHorizontal: 12, borderRadius: 23, overflow: 'hidden' }, mapLegend: { position: 'absolute', top: 14, left: 14, zIndex: 1, minHeight: 44, backgroundColor: C.white, paddingVertical: 10, paddingHorizontal: 13, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 7, boxShadow: '0 3px 12px #51403910' }, recenter: { position: 'absolute', right: 14, top: 14, zIndex: 1, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, nav: { flexDirection: 'row', borderTopWidth: 1, borderColor: C.line, paddingTop: 9, paddingBottom: 8, backgroundColor: C.white }, navItem: { flex: 1, minHeight: 48, alignItems: 'center', gap: 3 }, navIcon: { paddingHorizontal: 19, paddingVertical: 6, borderRadius: 14 }, bubbleText: { paddingVertical: 9, paddingHorizontal: 12 }, bubbleTaskActions: { paddingBottom: 9, paddingHorizontal: 12 }, bubble: { borderRadius: 19, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line }, composer: { flexShrink: 1, paddingHorizontal: 8, paddingVertical: 5, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.white }, taskToggle: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, messageInput: { flex: 1, minWidth: 0, maxHeight: 110, minHeight: 42, paddingHorizontal: 11, paddingVertical: 10, fontSize: 15, color: C.ink }, send: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: C.action } });

