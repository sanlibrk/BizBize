import { PairAvatar } from '../../components/PairAvatar';
import { usePairProfiles } from '../../components/PairProfileProvider';
import { profileLabel } from '../../lib/chatDisplayName';
import type { Member } from '../../types';
import { useColors } from '../../components/AppearanceProvider';
import type { ThemeColors } from '../../lib/themePreferences';
import { PrivatePhotoPicker, PrivatePhotoView } from '../../components/PrivatePhoto';
import { MEMORY_PHOTO_PLACEHOLDER, privatePhotosEnabled } from '../../lib/privatePhoto';
import { Bytes } from 'firebase/firestore';
import { VoiceComposer, VoicePlayButton, useVoicePlayback } from '../../components/VoiceNote';
import { MEMORY_VOICE_PLACEHOLDER, voiceNotesEnabled } from '../../lib/voiceNote';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Platform, PanResponder } from 'react-native';
import { BookHeart, CalendarDays, ChevronLeft, ChevronRight, Heart, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { Body, Button, Empty, Field, Heading, IconButton } from '../../components/ui';
import { useTranslation } from '../../i18n/provider';
import { errorSource } from '../../i18n/translate';
import type { DailyMemory, DailyMemoryActions, DailyMemoryInput } from '../../lib/dailyMemoryTypes';
import { civilDate, civilLabel, isCivilDay, MAX_DAILY_MEMORY_LENGTH, monthDays, monthKey, shiftMonth } from './calendar';
import { useDailyMemories } from './useDailyMemories';
import { noteKeyboardScrollTarget } from './noteKeyboardGeometry';
import { isComposerDismissDrag } from '../../lib/chatComposerGesture';

type Draft = { day: string; body: string; id?: string; voiceEdit?: DailyMemoryInput['voiceEdit']; photoEdit?: DailyMemoryInput['photoEdit'] };

export default function DailyMemories({ userId, preview, cloud, pairId, members = [] }: {
  userId: string; preview: boolean; pairId?: string; cloud: Partial<DailyMemoryActions>; members?: readonly Member[];
}) {
  const C = useColors();
  const s = makes(C);

  const router = useRouter();
  const { t, language, locale } = useTranslation();
  const {names,nickname}=usePairProfiles();
  const notes = useDailyMemories(userId, preview, cloud);
  const today = civilDate();
  const [month, setMonth] = useState(() => monthKey(today));
  const [selected, setSelected] = useState<string | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [recording, setRecording] = useState(false);
  const canVoice = voiceNotesEnabled && Platform.OS === 'ios' && !preview && !!pairId && !!notes.add;
  const canPhoto = privatePhotosEnabled && Platform.OS === 'ios' && !preview && !!pairId && !!notes.add;
  const [photoOffsets,setPhotoOffsets] = useState<Record<string,number>>({});
  const [photoWindow,setPhotoWindow] = useState({ top:0, height:1000 });
  const playback = useVoicePlayback(`${userId}:${pairId ?? ''}`);
  const play = (record: Parameters<typeof playback.play>[0]) => {
    if (!recording && !busy) void playback.play(record).catch(() => Alert.alert(t('Sesli mesaj oynatılamadı.')));
  };
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const noteInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const revealFocusedNote = useCallback(() => {
    const input = noteInput.current;
    const list = scroll.current;
    const viewport = list?.getNativeScrollRef();
    const content = list?.getInnerViewRef();
    const keyboard = Keyboard.metrics();
    if (!input?.isFocused() || !list || !viewport || !content || !keyboard) return;
    viewport.measureInWindow((_x, viewportWindowTop) => {
      input.measureLayout(content, (_left, inputContentTop, _width, inputHeight) => {
        input.measureInWindow((_inputX, inputWindowTop) => {
          if (input !== noteInput.current || list !== scroll.current || !input.isFocused()
              || Keyboard.metrics()?.screenY !== keyboard.screenY) return;
          const y = noteKeyboardScrollTarget({
            inputContentTop, inputWindowTop, inputHeight, viewportWindowTop, keyboardWindowTop: keyboard.screenY,
          });
          if (y !== undefined) list.scrollTo({ y, animated: false });
        });
      });
    });
  }, []);
  // Keep native interactive dismissal on the scroll view. Give the editor
  // heading a short pull gesture without intercepting the note's inner scroll.
  const dismissFromEditorHeading = React.useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_event, gesture) => Platform.OS === 'ios'
      && Keyboard.isVisible() && isComposerDismissDrag(gesture),
    onPanResponderGrant: Keyboard.dismiss,
  }), []);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const show = Keyboard.addListener('keyboardDidShow', revealFocusedNote);
    return () => show.remove();
  }, [revealFocusedNote]);
  const days = monthDays(month, language !== 'en');
  const entries = notes.entries.filter(entry => isCivilDay(entry.day))
    .sort((a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at));
  const counts = new Map<string, number>();
  for (const entry of entries) counts.set(entry.day, (counts.get(entry.day) ?? 0) + 1);
  const visible = selected ? entries.filter(entry => entry.day === selected) : entries;
  const dayHeading = (day: string) => civilLabel(day, locale, { dateStyle: 'full' });
  const toggleCalendar = () => {
    if (!showCalendar) setMonth(monthKey(draft?.day ?? selected ?? today));
    setShowCalendar(value => !value);
  };
  const selectDay = (day: string) => {
    if (busy) return;
    if (draft && !draft.id) setDraft({ ...draft, day });
    setSelected(day);
    setMonth(monthKey(day));
  };
  const draftLimit = draft?.id?.startsWith('task-') ? 2000 : MAX_DAILY_MEMORY_LENGTH;
  const currentEntry = entries.find(entry => entry.id === draft?.id);
  const nextVoice = draft?.voiceEdit;
  const editedVoice = nextVoice ? { id: 'unsaved-memory-voice',
    voice_bytes: Bytes.fromUint8Array(nextVoice.bytes), voice_seconds: nextVoice.seconds }
    : nextVoice === null ? undefined : currentEntry;
  const pickedPhoto = draft?.photoEdit;
  const keptPhoto = pickedPhoto === undefined && currentEntry?.photo_bytes ? currentEntry : undefined;
  const validDraft = !!draft && (!!draft.body.trim() || !!editedVoice?.voice_bytes || !!pickedPhoto || !!keptPhoto);
  const save = async () => {
    if (!draft || busy || recording || !validDraft) return;
    const body = draft.body.trim() || (editedVoice?.voice_bytes ? MEMORY_VOICE_PLACEHOLDER : MEMORY_PHOTO_PLACEHOLDER);
    if (!body || body.length > draftLimit || !isCivilDay(draft.day)) return;
    setBusy(true); setNotice('');
    try {
      const input = { day: draft.day, body, expectedPairId: pairId,
        ...(draft.voiceEdit !== undefined ? { voiceEdit: draft.voiceEdit } : {}),
        ...(draft.photoEdit !== undefined ? { photoEdit: draft.photoEdit } : {}) };
      if (draft.id && notes.update) await notes.update(draft.id, input);
      else if (!draft.id && notes.add) await notes.add(input);
      else throw new Error('Ortak anılar şu anda kullanılamıyor.');
      playback.stop(); setDraft(null);
    } catch (error) { setNotice(errorSource(error)); }
    finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    if (busy || !notes.remove) return;
    setBusy(true); setNotice('');
    try { await notes.remove(id); setPendingDelete(null); }
    catch (error) { setNotice(errorSource(error)); }
    finally { setBusy(false); }
  };
  const beginEdit = (entry: DailyMemory) => {
    setPendingDelete(null); setNotice(''); playback.stop(); setDraft({ id: entry.id, day: entry.day,
      body: (canVoice && entry.voice_bytes && entry.body === MEMORY_VOICE_PLACEHOLDER)
        || (canPhoto && entry.photo_bytes && entry.body === MEMORY_PHOTO_PLACEHOLDER) ? '' : entry.body });
  };
  return <ScrollView ref={scroll} scrollEventThrottle={150} onScroll={event => {
    const {contentOffset,layoutMeasurement}=event.nativeEvent;
    const top=Math.max(0,Math.floor(contentOffset.y/220)*220), height=Math.ceil(layoutMeasurement.height/220)*220;
    setPhotoWindow(previous => previous.top===top && previous.height===height ? previous : {top,height});
  }} automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} contentContainerStyle={s.page} keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'} alwaysBounceVertical={Platform.OS === 'ios' ? true : undefined} keyboardShouldPersistTaps="handled">
    <View style={s.intro}>
      <View style={s.introIcon}><Heart size={20} color={C.pink} /></View>
      <View style={s.introCopy}>
        <Heading size={23}>{t("Küçük anılarınız")}</Heading>
        <Body muted>{t("Bugünden hatırlamak istediğin bir satır yaz.")}</Body>
      </View>
    </View>
    {preview && <Body muted>{t("Bu notlar örnektir ve bu ekran oturumunda kalır.")}</Body>}
    {!preview && !notes.add && <Body muted>{t("Ortak anılar şu anda kullanılamıyor.")}</Body>}
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: showCalendar }} disabled={busy} onPress={toggleCalendar} style={s.calendarToggle}>
      <CalendarDays size={19} color={C.pink} />
      <Text style={s.actionLabel}>{showCalendar ? t("Takvimi kapat") : t("Takvimi aç")}</Text>
    </Pressable>
    {showCalendar && <View style={s.calendar}>
      <View style={s.monthNav}>
        <IconButton icon={ChevronLeft} label={t("Önceki ay")} onPress={() => setMonth(shiftMonth(month, -1))} />
        <Text accessibilityRole="header" style={s.month}>{civilLabel(month + '-01', locale, { month: 'long', year: 'numeric' })}</Text>
        <IconButton icon={ChevronRight} label={t("Sonraki ay")} onPress={() => setMonth(shiftMonth(month, 1))} />
      </View>
      <View style={s.week}>
        {days.slice(0, 7).map(day => <View key={day} style={s.cell}>
          <Text style={s.weekLabel}>{civilLabel(day, locale, { weekday: 'short' })}</Text>
        </View>)}
      </View>
      {Array.from({ length: 6 }, (_, week) => <View key={week} style={s.week}>
        {days.slice(week * 7, week * 7 + 7).map(day => {
          const active = day === (draft?.day ?? selected);
          const count = counts.get(day) ?? 0;
          return <View key={day} style={s.cell}>
            <Pressable accessibilityRole="button" accessibilityState={{ selected: active, disabled: busy }}
              accessibilityLabel={count ? t("{0}, {1} anı notu", dayHeading(day), count) : dayHeading(day)}
              disabled={busy} onPress={() => selectDay(day)}
              style={[s.day, day === today && s.today, active && s.activeDay]}>
              <Text style={[s.dayLabel, monthKey(day) !== month && { color: C.muted }, active && { color: C.white }]}>{Number(day.slice(-2))}</Text>
              {!!count && <View style={[s.dot, active && { backgroundColor: C.white }]} />}
            </Pressable>
          </View>;
        })}
      </View>)}
    </View>}
    {selected && <View style={s.filter}>
      <Body>{dayHeading(selected)}</Body>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => setSelected(null)} style={s.clear}>
        <Text style={s.actionLabel}>{t("Tüm günler")}</Text>
      </Pressable>
    </View>}
    {!draft && <Button title={t("Anı notu yaz")} icon={Plus} disabled={busy || !notes.add} onPress={() => {
      setNotice(''); setDraft({ day: selected ?? today, body: '' });
    }} />}
    {draft && <View style={s.card}>
      <View testID="daily-memory-editor-heading" collapsable={false} style={s.editorHeading}
        {...dismissFromEditorHeading.panHandlers}>
        <Heading size={19}>{draft.id ? t("Anı notunu düzenle") : t("Yeni anı notu")}</Heading>
        <Body muted>{dayHeading(draft.day)}</Body>
      </View>
      {!draft.id && !showCalendar && <Button title={t("Takvimden tarih seç")} secondary icon={CalendarDays} disabled={busy} onPress={toggleCalendar} />}
      <Field ref={noteInput} label={t("Anı notun")} testID="daily-memory-input" placeholder={t("Bugün neyi hatırlamak istersin?")}
        style={s.noteInput} value={draft.body}
        onFocus={() => { if (Platform.OS === 'ios' && Keyboard.isVisible()) revealFocusedNote(); }}
        onChangeText={body => setDraft(previous => previous ? { ...previous, body } : previous)} editable={!busy} multiline scrollEnabled maxLength={draftLimit} />
      {canVoice && <View style={s.actions}>
        {editedVoice?.voice_bytes && <VoicePlayButton message={editedVoice}
          playing={editedVoice.id === playback.playing} position={playback.positionFor(editedVoice.id)} onSeek={seconds=>playback.seek(editedVoice.id,seconds)} onPress={() => play(editedVoice)} />}
        {editedVoice?.voice_bytes && <Button title={t('Ses kaydını kaldır')} secondary disabled={busy || recording}
          onPress={() => { playback.stop(); setDraft(previous => previous
            ? { ...previous, voiceEdit: currentEntry?.voice_bytes ? null : undefined } : previous); }} />}
        {!busy && <VoiceComposer attach stopPlayback={playback.stop} recordingChanged={setRecording}
          send={async (bytes, seconds) => { playback.stop(); setDraft(previous => previous
            ? { ...previous, voiceEdit: { bytes, seconds } } : previous); }} />}
      </View>}
      {canPhoto && <View style={s.actions}>
        <PrivatePhotoPicker add camera mode="memory" disabled={busy || recording} onSelect={async photo =>
          setDraft(previous => previous ? { ...previous, photoEdit:photo } : previous)} />
        {(pickedPhoto || keptPhoto) && <>
          <PrivatePhotoView photo={keptPhoto} draft={pickedPhoto ?? undefined} disabled={recording || busy} />
          <Button title={t('Fotoğrafı kaldır')} secondary disabled={busy || recording}
            onPress={() => setDraft(previous => previous
              ? { ...previous, photoEdit:currentEntry?.photo_bytes ? null : undefined } : previous)} />
        </>}
      </View>}
      <View style={s.actions}>
        <Button title={t("Kaydet")} busy={busy} disabled={!validDraft || recording} onPress={() => void save()} />
        <Button title={t("Vazgeç")} secondary disabled={busy} onPress={() => { playback.stop(); setRecording(false); setDraft(null); setNotice(''); }} />
      </View>
    </View>}
    {!!notice && <View accessibilityLiveRegion="polite"><Body>{t(notice)}</Body></View>}
    {!visible.length && <Empty title={selected ? t("Bu günde not yok") : t("Anı defteriniz boş")}
      text={t("Birlikte yaşadığınız küçük bir anı, tarihiyle burada kalsın.")} icon={BookHeart} />}
    {visible.map((entry, index) => {
      const hasPhoto=canPhoto && !!entry.photo_bytes;
      const member=members.find(person=>person.user_id===entry.author_id&&person.couple_id===pairId);
      const offset=photoOffsets[entry.id];
      const displayThumbnail=offset===undefined ? index<5 : offset>=photoWindow.top-380 && offset<=photoWindow.top+photoWindow.height+220;
      return <React.Fragment key={entry.id}>
      {(index === 0 || visible[index - 1].day !== entry.day) &&
        <Text accessibilityRole="header" style={s.dayGroup}>{dayHeading(entry.day)}</Text>}
      <View style={s.card} testID={hasPhoto ? "memory-photo-card" : undefined}
        onLayout={hasPhoto ? event => {
          const y=event.nativeEvent.layout.y;
          setPhotoOffsets(previous => previous[entry.id]===y ? previous : {...previous,[entry.id]:y});
        } : undefined}>
        {hasPhoto && <PrivatePhotoView photo={entry} card thumbnail={displayThumbnail} disabled={recording || busy} />}
        {hasPhoto && <Text testID="memory-photo-date" style={s.noteAuthor}>{dayHeading(entry.day)}</Text>}
        {entry.source_task_id && <Text style={s.noteAuthor}>{t("Tamamlanan görevden")}</Text>}
        <Body>{entry.voice_bytes && entry.body === MEMORY_VOICE_PLACEHOLDER ? t('Sesli anı')
          : entry.photo_bytes && entry.body === MEMORY_PHOTO_PLACEHOLDER ? t('Fotoğraflı anı') : entry.body}</Body>
        {canVoice && entry.voice_bytes && <VoicePlayButton message={entry}
          playing={entry.id === playback.playing} position={playback.positionFor(entry.id)} onSeek={seconds=>playback.seek(entry.id,seconds)} onPress={() => play(entry)} />}
        <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
          {member && <PairAvatar member={member} size={23}/>}
          <Text style={s.noteAuthor}>{profileLabel(entry.author_id,userId,names,member ? nickname : undefined,t(entry.author_id === userId ? "Sen" : "Partnerin"))}</Text>
        </View>
        {!preview && entry.author_id !== userId && <Button title={t("Bu anıyı bildir")} secondary disabled={busy} onPress={() => router.push({ pathname: '/report', params: { kind: 'memory', id: entry.id } })} />}
        {entry.author_id === userId && !draft && pendingDelete !== entry.id && <View style={s.actions}>
          {notes.update && <Button title={t("Düzenle")} secondary icon={Pencil} disabled={busy} onPress={() => beginEdit(entry)} />}
          {notes.remove && <Button title={t("Sil")} secondary icon={Trash2} disabled={busy} onPress={() => {
            setNotice(''); setPendingDelete(entry.id);
          }} />}
        </View>}
        {entry.author_id === userId && pendingDelete === entry.id && <View style={s.actions}>
          <Body>{t("Bu anı notu ikiniz için de silinsin mi?")}</Body>
          <Button title={t("Anı notunu sil")} busy={busy} onPress={() => void remove(entry.id)} />
          <Button title={t("Vazgeç")} secondary disabled={busy} onPress={() => setPendingDelete(null)} />
        </View>}
      </View>
    </React.Fragment>; })}
  </ScrollView>;
}

const makes = (C: ThemeColors) => StyleSheet.create({
  page: { padding: 17, gap: 13, flexGrow: 1 },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  introIcon: { width: 43, height: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: C.pale },
  introCopy: { flex: 1, gap: 2 },
  calendarToggle: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 48, paddingHorizontal: 14, borderWidth: 1, borderColor: C.line, borderRadius: 15, backgroundColor: C.white },
  actionLabel: { color: C.pink, fontSize: 14, fontWeight: '700' },
  calendar: { backgroundColor: C.white, borderRadius: 17, borderWidth: 1, borderColor: C.line, padding: 4, paddingBottom: 8 },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { color: C.ink, fontWeight: '700', fontSize: 16, textAlign: 'center', flex: 1 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, minWidth: 0, alignItems: 'stretch' },
  weekLabel: { textAlign: 'center', color: C.muted, paddingVertical: 5, fontSize: 11 },
  day: { minHeight: 44, justifyContent: 'center', alignItems: 'center', margin: 1, borderRadius: 10 },
  dayLabel: { color: C.ink, fontSize: 14, fontWeight: '600' },
  today: { borderWidth: 1, borderColor: C.pink },
  activeDay: { backgroundColor: C.pink },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.pink, position: 'absolute', bottom: 4 },
  filter: { justifyContent: 'space-between', alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap' },
  clear: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 3 },
  card: { borderRadius: 17, padding: 14, borderWidth: 1, borderColor: C.line, gap: 10, backgroundColor: C.white },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  editorHeading: { gap: 10 },
  noteInput: { height: 116 },
  dayGroup: { color: C.muted, fontSize: 13, fontWeight: '700', paddingTop: 5 },
  noteAuthor: { color: C.muted, fontWeight: '600', fontSize: 12 },
});
