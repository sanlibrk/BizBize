import { errorSource } from '../i18n/translate';
import { useTranslation } from '../i18n/provider';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Map as MapIcon, MessageCircle, BookHeart, Settings as SettingsIcon, LocateFixed, Heart, Send, ListTodo, Check, MapPin, Pin, ChevronDown, ChevronUp, X } from 'lucide-react-native';
import { useApp } from '../store';
import { backendMode, isSparkNotes } from '../lib/firebase';
import SharedMap from '../components/SharedMap';
import { Body, Button, C, Empty, Heading, IconButton, serif } from '../components/ui';
import { dateLabel, locationState, relativeTime } from '../domain';
import type { Coordinate, LiveLocation, Message } from '../types';
import type { DailyMemoryActions } from '../lib/dailyMemoryTypes';
import DailyMemories from '../features/daily-memories/DailyMemories';
import { watchSparkOpenTasks } from '../lib/sparkNotes';
import { selectPinnedTasks } from '../lib/pinnedTasks';

export default function Home({ tab }: { tab: 'map' | 'chat' | 'album' }) {
  const { t } = useTranslation();
  const app = useApp();
  const router = useRouter();
  const params = useLocalSearchParams<{ lat?: string; lng?: string; focusKey?: string }>();
  const focus = useMemo(() => {
    const latitude = Number(params.lat), longitude = Number(params.lng);
    return params.lat && params.lng && Number.isFinite(latitude) && Math.abs(latitude) <= 90 && Number.isFinite(longitude) && Math.abs(longitude) <= 180 ? { latitude, longitude, focusKey: params.focusKey } : undefined;
  }, [params.lat, params.lng, params.focusKey]);
  const setFocus = (point: Coordinate) => router.setParams({ lat: String(point.latitude), lng: String(point.longitude), focusKey: String(Date.now()) });
  const setSheet = (_screen: string) => router.push('/settings');
  const setTab = (next: 'map' | 'chat' | 'album') => router.replace(`/${next}`);
  const sharing = app.data.locations.some(location => location.sharing);
  const [, tick] = useState(0);
  useEffect(() => {
    if (tab !== 'map' || !sharing) return;
    const timer = setInterval(() => tick(current => current + 1), 15000);
    return () => clearInterval(timer);
  }, [tab, sharing]);
  return <View style={{ flex: 1 }}>
    <View style={s.header}>
      <View style={s.headerMark}><Heart size={20} color={C.pink} strokeWidth={2} /></View>
      <View style={s.headerTitle}><Heading size={23}>{tab === 'map' ? t("Konum") : tab === 'chat' ? t("Sohbet") : t("Anılar")}</Heading><Text style={s.headerSubtitle}>{t("İkinize özel alan")}</Text></View>
      <IconButton icon={SettingsIcon} label={t("Ayarlar ve konum paylaşımı")} onPress={() => setSheet('settings')} />
    </View>
    {(app.preview || backendMode === 'emulator' || /bağlantısı yok|^Bağlantı yok|kota/i.test(app.sync)) && <View style={s.modeBar}><View style={[s.tinyDot, { backgroundColor: C.pink }]} /><Text style={s.modeText}>{app.preview ? t("ÖNİZLEME · Örnek kişiler ve konumlar, canlı değil") : backendMode === 'emulator' ? t("FIREBASE EMÜLATÖRÜ · Yerel test · bulut değil") : t(app.sync)}</Text></View>}
    {!!app.error && <Pressable accessibilityRole="button" accessibilityLabel={t("Uyarıyı kapat")} onPress={() => app.setError('')} style={{ paddingHorizontal: 24, paddingVertical: 10, backgroundColor: C.pale }}><Body style={{ color: C.pink }}>{t(app.error)} ×</Body></Pressable>}
    {tab === 'map' && <View style={{ flex: 1 }}>
      <View style={s.people}><LocationCard me location={app.data.locations.find(l => l.user_id === app.userId)} preview={app.preview} onPress={() => setSheet('settings')} /><View style={{ width: 1, backgroundColor: C.line, marginVertical: 9 }} /><LocationCard location={app.data.locations.find(l => l.user_id !== app.userId)} preview={app.preview} onPress={() => { const partner = app.data.locations.find(l => l.user_id !== app.userId && l.sharing); if (partner) setFocus({ latitude: partner.latitude, longitude: partner.longitude }); }} /></View>
      <View style={s.map}><SharedMap memories={[]} locations={app.data.locations} userId={app.userId} preview={app.preview} onMemory={() => {}} focus={focus} />
        <View style={s.mapLegend}><MapPin size={13} color={C.green} /><Text style={{ color: C.ink, fontSize: 11 }}>{app.preview ? t("Örnek konum") : t("Partner konumu")}</Text></View>
        {sharing && <View style={s.recenter}><IconButton icon={LocateFixed} label={t("Paylaşılan konuma odaklan")} onPress={() => {
          const point = app.data.locations.find(location => location.sharing && location.user_id !== app.userId)
            ?? app.data.locations.find(location => location.sharing);
          if (point) setFocus(point);
        }} /></View>}
      </View>
      <View style={s.mapFooter}><Body muted>{t("Konumunu yalnızca istediğinde partnerinle paylaşabilirsin.")}</Body></View>
    </View>}
    {tab === 'chat' && <Chat key={JSON.stringify([app.preview, app.userId, app.coupleId])} />}
    {tab === 'album' && <DailyMemories userId={app.userId} preview={app.preview} cloud={app as Partial<DailyMemoryActions>} />}
    <View style={s.nav}>{([{ id: 'map', title: t("Konum"), icon: MapIcon }, { id: 'chat', title: t("Sohbet"), icon: MessageCircle }, { id: 'album', title: t("Anılar"), icon: BookHeart }] as const).map(item => <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: tab === item.id }} accessibilityLabel={item.title} onPress={() => setTab(item.id)} style={s.navItem}><View style={[s.navIcon, tab === item.id && { backgroundColor: C.pink }]}><item.icon size={21} strokeWidth={1.6} color={tab === item.id ? C.white : C.muted} /></View><Text style={{ color: tab === item.id ? C.pink : C.muted, fontSize: 10, fontWeight: tab === item.id ? '600' : '400' }}>{item.title}</Text></Pressable>)}</View>
  </View>;
}
function LocationCard({ me = false, location, preview, onPress }: { me?: boolean; location?: LiveLocation; preview: boolean; onPress: () => void }) {
  const { t, language } = useTranslation();
  const state = locationState(location);
  return <Pressable accessibilityRole="button" onPress={onPress} style={s.personCard}><View style={[s.avatar, { backgroundColor: me ? '#E2EBE5' : C.pale }]}><Text style={{ fontFamily: serif, fontSize: 20, color: me ? C.green : C.pink }}>{me ? t("S") : 'P'}</Text><View style={[s.avatarDot, { backgroundColor: preview || state !== 'recent' ? '#B9ABA0' : C.green }]} /></View><View style={{ flex: 1, gap: 5 }}><Text style={{ fontSize: 12, fontWeight: '600', color: C.ink }}>{me ? t("Sen") : t("Partnerin")} <Text style={{ color: C.muted, fontWeight: '400', fontSize: 10 }}>{preview ? t("· örnek") : state === 'recent' ? t("· güncel") : ''}</Text></Text><Text numberOfLines={2} style={{ fontSize: 9, lineHeight: 13, color: C.muted }}>{preview ? t("Canlı değil · örnek konum") : state === 'off' ? (me ? t("Paylaşımını aç ↗") : t("Konum paylaşılmıyor")) : `${relativeTime(location!.captured_at, undefined, language)}${state === 'stale' ? t(" · eski konum") : ''}`}</Text></View></Pressable>;
}
const composerBottomPadding = 17;

function Chat() {
  const { t } = useTranslation();
  const router = useRouter();
  const app = useApp(); const [body, setBody] = useState(''); const [task, setTask] = useState(false); const [busy, setBusy] = useState(false); const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const atBottom = useRef(true);
  const [keyboardVisible, setKeyboardVisible] = useState(() => Platform.OS === 'ios' && Keyboard.isVisible());
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const show = Keyboard.addListener('keyboardWillShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const pending = useRef(false), draftVersion = useRef(0), mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const [taskSnapshot, setTaskSnapshot] = useState<Message[]>();
  const [showTasks, setShowTasks] = useState(false);
  const [detailId, setDetailId] = useState<string>();
  const [completing, setCompleting] = useState<Record<string, Message>>({});
  const pendingTasks = useRef(new Set<string>());
  const taskOffsets = useRef(new Map<string, number>());
  const conversation = app.coupleId;
  const paired = app.data.members.length === 2;
  useEffect(() => {
    if (!isSparkNotes || app.preview || !conversation || !paired) return;
    return watchSparkOpenTasks(conversation, setTaskSnapshot, () => setTaskSnapshot(undefined));
  }, [app.preview, conversation, paired]);
  const taskSource = taskSnapshot ?? app.data.messages;
  const pins = useMemo(() => selectPinnedTasks(taskSource, Object.values(completing)), [taskSource, completing]);
  const firstPin = pins[0];
  const detail = pins.find(item => item.id === detailId);
  const openTask = (item: Message) => {
    const y = taskOffsets.current.get(item.id);
    setShowTasks(false);
    if (app.data.messages.some(message => message.id === item.id) && y !== undefined && scroll.current) {
      setDetailId(undefined);
      atBottom.current = false;
      scroll.current.scrollTo({ y, animated: true });
    } else setDetailId(item.id);
  };
  const { complete, setError } = app;
  const completeTask = useCallback(async (item: Message) => {
    if (pendingTasks.current.has(item.id)) return;
    pendingTasks.current.add(item.id);
    setCompleting(current => ({ ...current, [item.id]: item }));
    try {
      await complete(item.id);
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
  }, [complete, setError]);
  const measureTask = useCallback((id: string, y: number) => { taskOffsets.current.set(id, y); }, []);
  const report = useCallback((id: string) => router.push({ pathname: '/report', params: { kind: 'message', id } }), [router]);
  const rows = useMemo(() => app.data.messages.map(message => <ChatRow key={message.id}
    {...message} me={message.author_id === app.userId} canReport={!app.preview}
    completing={Boolean(completing[message.id])} onComplete={completeTask} onMeasure={measureTask} onReport={report} />),
  [app.data.messages, app.preview, app.userId, completeTask, completing, measureTask, report]);
  const send = async () => {
    if (pending.current || !body.trim()) return;
    pending.current = true;
    setBusy(true);
    const sentVersion = draftVersion.current;
    try {
      atBottom.current = true;
      await app.send(body, task);
      if (!mounted.current) return;
      if (draftVersion.current === sentVersion) { setBody(''); setTask(false); }
      scroll.current?.scrollToEnd({ animated: true });
    } catch (e) {
      if (mounted.current) app.setError(errorSource(e, 'Mesaj gönderilemedi.'));
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.cream }}>
    {!!firstPin && <View style={s.pinned}>
      <View style={s.pinRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("Sabitlenen görev") + ': ' + firstPin.body}
          onPress={() => openTask(firstPin)} style={s.pinMain}>
          <Pin size={15} color={C.pink} /><Text style={s.pinSummary} numberOfLines={1}>{firstPin.body}</Text>
        </Pressable>
        {pins.length > 1 && <Pressable accessibilityRole="button" accessibilityState={{ expanded: showTasks }}
          accessibilityLabel={t("Açık görevler ({0})", pins.length)}
          onPress={() => { setDetailId(undefined); setShowTasks(value => !value); }} style={s.pinCount}>
          <Text style={s.pinCountText}>+{pins.length - 1}</Text>
          {showTasks ? <ChevronUp size={14} color={C.pink} /> : <ChevronDown size={14} color={C.pink} />}
        </Pressable>}
      </View>
      {showTasks && pins.length > 1 && <ScrollView style={s.pinList} keyboardShouldPersistTaps="handled">
        {pins.map(item => <Pressable key={item.id} accessibilityRole="button"
          accessibilityLabel={t("Sabitlenen görev") + ': ' + item.body}
          onPress={() => openTask(item)} style={s.pinListItem}>
          <ListTodo size={15} color={C.pink} /><Text style={s.pinSummary} numberOfLines={2}>{item.body}</Text>
        </Pressable>)}
      </ScrollView>}
      {!!detail && <View style={s.pinDetail}>
        <View style={s.pinRow}>
          <Text style={s.pinSummary}>{t("Sabitlenen görev")}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t("Görev ayrıntısını kapat")}
            style={s.pinCount} onPress={() => setDetailId(undefined)}><X size={17} color={C.pink} /></Pressable>
        </View>
        <ScrollView style={s.pinDetailBody} keyboardShouldPersistTaps="handled"><Body>{detail.body}</Body></ScrollView>
        <Button title={t("Tamamladım")} icon={Check} secondary busy={!!completing[detail.id]} onPress={() => void completeTask(detail)} />
      </View>}
    </View>}
    <ScrollView ref={scroll} onContentSizeChange={() => { if (atBottom.current) scroll.current?.scrollToEnd({ animated: false }); }}
      onScroll={({ nativeEvent }) => { const { contentOffset, layoutMeasurement, contentSize } = nativeEvent; atBottom.current = contentSize.height - layoutMeasurement.height - contentOffset.y < 90; }}
      scrollEventThrottle={32} keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'} alwaysBounceVertical={Platform.OS === 'ios' ? true : undefined} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 14, gap: 8, flexGrow: 1 }}>
    {app.data.messages.length === 0 && <Empty title={t("İlk merhabayı sen söyle")} text={t("Bir mesaj gönder veya birlikte yapacağınız küçük bir görev paylaş.")} icon={MessageCircle} />}
    {rows}
  </ScrollView><View style={s.composer}>{task && <Text style={{ color: C.pink, fontSize: 10, marginBottom: 8 }}>{t("Bir görev gönderiyorsun · partnerin tamamlayabilir")}</Text>}<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Pressable accessibilityRole="button" accessibilityLabel={task ? t("Mesaja geç") : t("Görev gönder")} accessibilityState={{ selected: task }} onPress={() => { draftVersion.current++; setTask(t => !t); }} style={[s.taskToggle, task && { backgroundColor: C.pink }]}><ListTodo size={21} color={task ? C.white : C.pink} strokeWidth={1.6} /></Pressable><TextInput accessibilityLabel={task ? t("Görev metni") : t("Mesaj")} style={s.messageInput} placeholder={task ? t("Birlikte yapılacak küçük bir şey…") : t("İçinden geçen bir şey…")} placeholderTextColor={C.muted} value={body} maxLength={2000} onChangeText={value => { draftVersion.current++; setBody(value); }} multiline /><Pressable accessibilityRole="button" accessibilityLabel={t("Gönder")} accessibilityState={{ disabled: busy || !body.trim(), busy }} disabled={busy || !body.trim()} onPress={() => void send()} style={[s.send, (busy || !body.trim()) && { opacity: .4 }]}><Send size={18} color="#fff" strokeWidth={1.6} /></Pressable></View>
    {/* Interactive gesture only in the original composer padding; never reserve more layout space. */}
    {keyboardVisible && <ScrollView style={s.composerBottomGesture}
      keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled"
      alwaysBounceVertical showsVerticalScrollIndicator={false} accessible={false}
      accessibilityElementsHidden contentContainerStyle={s.composerBottomGestureContent}>
    </ScrollView>}
  </View></KeyboardAvoidingView>;
}
type ChatRowProps = Message & {
  me: boolean; canReport: boolean; completing: boolean;
  onComplete: (message: Message) => Promise<void>;
  onMeasure: (id: string, y: number) => void;
  onReport: (id: string) => void;
};

// Scalar message props keep unaffected rows stable even if Firestore re-creates the snapshot objects.
const ChatRow = memo(function ChatRow({
  me, canReport, completing, onComplete, onMeasure, onReport, ...message
}: ChatRowProps) {
  const { t, language, locale } = useTranslation();
  const isTask = message.kind === 'task';
  const eventDate = message.created_at;
  const stamp = useMemo(() => `${dateLabel(eventDate, language)} · ${new Date(eventDate).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`,
    [eventDate, language, locale]);
  return <View onLayout={isTask ? event => onMeasure(message.id, event.nativeEvent.layout.y) : undefined}
    style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: '88%', gap: 5 }}>
    <View style={[s.bubble, { backgroundColor: me ? C.pale : C.white, borderBottomRightRadius: me ? 5 : 19, borderBottomLeftRadius: me ? 19 : 5 }]}>
      {isTask && <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginBottom: 9 }}>
        {message.completed_at ? <Check size={14} color={C.green} /> : <ListTodo size={14} color={C.pink} />}
        <Text style={{ color: message.completed_at ? C.green : C.pink, letterSpacing: 1, fontSize: 9, fontWeight: '600' }}>{message.completed_at ? t("TAMAMLANDI") : t("KÜÇÜK BİR GÖREV")}</Text>
      </View>}
      <Body>{message.body}</Body>
      {isTask && !message.completed_at && <View style={{ marginTop: 13, gap: 8 }}>
        <Button title={t("Tamamladım")} secondary icon={Check} busy={completing} onPress={() => void onComplete(message)} />
      </View>}
    </View>
    {!me && canReport && <Pressable accessibilityRole="button" accessibilityLabel={t("Mesajı bildir")} onPress={() => onReport(message.id)}
      style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Text style={{ color: C.muted, fontSize: 11 }}>{t("Mesajı bildir")}</Text></Pressable>}
    <Text style={{ color: C.muted, fontSize: 9, alignSelf: me ? 'flex-end' : 'flex-start' }}>{stamp}</Text>
  </View>;
});
const s = StyleSheet.create({
  pinned: { flexShrink: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line, backgroundColor: C.white },
  pinRow: { flexDirection: 'row', alignItems: 'center' },
  pinMain: { flex: 1, minHeight: 44, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 9 },
  pinSummary: { flex: 1, color: C.ink, fontWeight: '600', fontSize: 13 },
  pinCount: { flexShrink: 0, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 5, paddingHorizontal: 12 },
  pinCountText: { color: C.pink, fontWeight: '600', fontSize: 12 },
  pinList: { maxHeight: 150 },
  pinListItem: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 16, paddingVertical: 5, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  pinDetail: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line, paddingHorizontal: 16, paddingBottom: 8 },
  pinDetailBody: { maxHeight: 100, marginBottom: 8 },
   header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 9, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line, backgroundColor: C.white }, headerMark: { width: 42, height: 42, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.pale }, headerTitle: { flex: 1, gap: 2 }, headerSubtitle: { color: C.muted, fontSize: 12 }, modeBar: { marginHorizontal: 12, marginTop: 6, borderRadius: 8, backgroundColor: C.pale, paddingVertical: 7, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }, modeText: { flex: 1, fontSize: 11, color: C.muted }, tinyDot: { width: 5, height: 5, borderRadius: 4 }, people: { flexDirection: 'row', paddingHorizontal: 23, paddingVertical: 13, gap: 14 }, personCard: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 }, avatar: { width: 37, height: 37, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, avatarDot: { width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: C.cream, position: 'absolute', right: -1, bottom: 1 }, map: { flex: 1, minHeight: 190, position: 'relative', backgroundColor: '#EBEDE2', marginHorizontal: 12, borderRadius: 23, overflow: 'hidden' }, mapLegend: { position: 'absolute', top: 14, left: 14, backgroundColor: '#FFFEFBF0', paddingVertical: 10, paddingHorizontal: 13, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 7, boxShadow: '0 3px 12px #51403910' }, recenter: { position: 'absolute', right: 14, top: 14 }, mapFooter: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 14 }, nav: { flexDirection: 'row', borderTopWidth: 1, borderColor: C.line, paddingTop: 9, paddingBottom: 8, backgroundColor: C.white }, navItem: { flex: 1, minHeight: 48, alignItems: 'center', gap: 3 }, navIcon: { paddingHorizontal: 19, paddingVertical: 6, borderRadius: 14 }, bubble: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: 19, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line }, composer: { padding: 15, paddingBottom: composerBottomPadding, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.white }, composerBottomGesture: { position: 'absolute', left: 0, right: 0, bottom: 0, height: composerBottomPadding }, composerBottomGestureContent: { minHeight: composerBottomPadding }, taskToggle: { width: 35, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, messageInput: { flex: 1, maxHeight: 110, minHeight: 42, padding: 11, backgroundColor: C.cream, borderRadius: 15, fontSize: 13, color: C.ink }, send: { width: 41, height: 41, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: C.pink } });

