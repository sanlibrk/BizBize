import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Platform, PanResponder } from 'react-native';
import { BookHeart, CalendarDays, ChevronLeft, ChevronRight, Heart, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { Body, Button, C, Empty, Field, Heading, IconButton } from '../../components/ui';
import { useTranslation } from '../../i18n/provider';
import { errorSource } from '../../i18n/translate';
import type { DailyMemory, DailyMemoryActions } from '../../lib/dailyMemoryTypes';
import { civilDate, civilLabel, isCivilDay, MAX_DAILY_MEMORY_LENGTH, monthDays, monthKey, shiftMonth } from './calendar';
import { useDailyMemories } from './useDailyMemories';
import { noteKeyboardScrollTarget } from './noteKeyboardGeometry';
import { isComposerDismissDrag } from '../../lib/chatComposerGesture';

type Draft = { day: string; body: string; id?: string };

export default function DailyMemories({ userId, preview, cloud }: {
  userId: string; preview: boolean; cloud: Partial<DailyMemoryActions>;
}) {
  const router = useRouter();
  const { t, language, locale } = useTranslation();
  const notes = useDailyMemories(userId, preview, cloud);
  const today = civilDate();
  const [month, setMonth] = useState(() => monthKey(today));
  const [selected, setSelected] = useState<string | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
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
  const save = async () => {
    if (!draft || busy) return;
    const body = draft.body.trim();
    if (!body || body.length > draftLimit || !isCivilDay(draft.day)) return;
    setBusy(true); setNotice('');
    try {
      if (draft.id && notes.update) await notes.update(draft.id, { day: draft.day, body });
      else if (!draft.id && notes.add) await notes.add({ day: draft.day, body });
      else throw new Error('Ortak anılar şu anda kullanılamıyor.');
      setDraft(null);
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
    setPendingDelete(null); setNotice(''); setDraft({ id: entry.id, day: entry.day, body: entry.body });
  };
  return <ScrollView ref={scroll} automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} contentContainerStyle={s.page} keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'} alwaysBounceVertical={Platform.OS === 'ios' ? true : undefined} keyboardShouldPersistTaps="handled">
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
        onChangeText={body => setDraft({ ...draft, body })} editable={!busy} multiline scrollEnabled maxLength={draftLimit} />
      <View style={s.actions}>
        <Button title={t("Kaydet")} busy={busy} disabled={!draft.body.trim()} onPress={() => void save()} />
        <Button title={t("Vazgeç")} secondary disabled={busy} onPress={() => { setDraft(null); setNotice(''); }} />
      </View>
    </View>}
    {!!notice && <View accessibilityLiveRegion="polite"><Body>{t(notice)}</Body></View>}
    {!visible.length && <Empty title={selected ? t("Bu günde not yok") : t("Anı defteriniz boş")}
      text={t("Birlikte yaşadığınız küçük bir anı, tarihiyle burada kalsın.")} icon={BookHeart} />}
    {visible.map((entry, index) => <React.Fragment key={entry.id}>
      {(index === 0 || visible[index - 1].day !== entry.day) &&
        <Text accessibilityRole="header" style={s.dayGroup}>{dayHeading(entry.day)}</Text>}
      <View style={s.card}>
        {entry.source_task_id && <Text style={s.noteAuthor}>{t("Tamamlanan görevden")}</Text>}
        <Body>{entry.body}</Body>
        <Text style={s.noteAuthor}>{entry.author_id === userId ? t("Sen") : t("Partnerin")}</Text>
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
    </React.Fragment>)}
  </ScrollView>;
}

const s = StyleSheet.create({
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
