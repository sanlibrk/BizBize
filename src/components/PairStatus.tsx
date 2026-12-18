import { deliveryEnabled } from '../lib/deliveryPolicy';
import { useColors } from './AppearanceProvider';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Switch, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useApp } from '../store';
import { useTranslation } from '../i18n/provider';
import { relativeTime } from '../domain';
import type { Message } from '../types';
import { watchReceipt, setReceiptPref, confirmVisibleReceipt } from '../lib/receipts';
import { chooseVisibleIncoming, READ_DWELL_MS, READ_THROTTLE_MS, type Receipt, type RowBounds, type Viewport } from '../lib/receiptPolicy';
import { Body, Heading } from './ui';
import { pingPresence, presenceAvailable, setPresencePreference, stopTyping, updateTyping, watchPresence, watchTyping } from '../lib/presence';
import {
  PRESENCE_HEARTBEAT_MS, PRESENCE_LEASE_MS, presenceLabel, type PresenceData, type PresencePrefs,
  TYPING_EXPIRY_MS, TYPING_IDLE_MS, TYPING_SEND_MS, typingActive,
} from '../lib/presencePolicy';

function subscribeForeground(onChange: () => void) {
  const listener = AppState.addEventListener('change', onChange);
  return () => listener.remove();
}
const getForegroundSnapshot = () => AppState.currentState === 'active';
const getServerForegroundSnapshot = () => false;

function useForeground() {
  return useSyncExternalStore(subscribeForeground, getForegroundSnapshot, getServerForegroundSnapshot);
}

function useStatusScope() {
  const app = useApp();
  const other = app.data.members.find(member => member.user_id !== app.userId)?.user_id;
  return presenceAvailable && !app.preview && app.session?.user.emailVerified && app.startup === 'chat' && app.coupleId && other
    ? [app.coupleId, app.userId, other] as const : undefined;
}
function usePresence(uid: string | undefined, pairId: string | undefined, partner = false, onSnapshotTime?: (now: number) => void) {
  const key = pairId && uid ? JSON.stringify([pairId, uid]) : undefined;
  const [snapshot, set] = useState<{ key: string; data: PresenceData | undefined; failed?: boolean }>();
  useEffect(() => {
    if (!key || !uid || !pairId) return;
    let live = true;
    const unsubscribe = watchPresence(uid, pairId, data => {
      if (live) { onSnapshotTime?.(Date.now()); set({ key, data }); }
    },
      () => { if (live) set({ key, data: undefined, failed: true }); }, partner);
    return () => { live = false; unsubscribe(); set(old => old?.key === key ? undefined : old); };
  }, [key, uid, pairId, partner, onSnapshotTime]);
  return key && snapshot?.key === key ? snapshot : undefined;
}

export function PresenceLifecycle() {
  const [pairId, uid] = useStatusScope() ?? [];
  const { data } = usePresence(uid, pairId) ?? {};
  const optedIn = Boolean(data?.online_enabled || data?.last_seen_enabled);
  const ready = data?.signalMs !== undefined;
  const foreground = useForeground();
  useEffect(() => {
    if (!uid || !pairId || !optedIn || !ready || !foreground) return;
    let active = true;
    const current = () => active && AppState.currentState === 'active';
    const tick = () => { if (current()) void pingPresence(uid, pairId, current).catch(() => {}); };
    tick();
    const id = setInterval(tick, PRESENCE_HEARTBEAT_MS);
    return () => { active = false; clearInterval(id); };
  }, [uid, pairId, optedIn, ready, foreground]);
  // Turning on a second preference resets the status timestamp; refresh without waiting for the interval.
  const reset = ready && data?.signalMs === null;
  useEffect(() => {
    if (!uid || !pairId || !optedIn || !reset || !foreground) return;
    let active = true;
    void pingPresence(uid, pairId, () => active && AppState.currentState === 'active').catch(() => {});
    return () => { active = false; };
  }, [uid, pairId, optedIn, reset, foreground]);
  return null;
}

const TypingSetting = createContext<{ enabled: boolean; set: (next: boolean) => Promise<void> }>({
  enabled: false, set: async () => {},
});
export function TypingSettingProvider({ children }: { children: React.ReactNode }) {
  const [, uid] = useStatusScope() ?? [];
  const key = uid ? 'bizbize.typing-enabled.v1.' + uid : undefined;
  const [setting, setSetting] = useState<{ key: string; enabled: boolean }>();
  useEffect(() => {
    if (!key) return;
    let active = true;
    void AsyncStorage.getItem(key).then(value => { if (active) setSetting({ key, enabled: value !== 'off' }); }).catch(() => {});
    return () => { active = false; };
  }, [key]);
  return <TypingSetting.Provider value={{
    enabled: key !== undefined && setting?.key === key && setting.enabled,
    set: async next => { if (key) { await AsyncStorage.setItem(key, next ? 'on' : 'off'); setSetting({ key, enabled: next }); } },
  }}>{children}</TypingSetting.Provider>;
}

export function PairStatusSettings() {
  const C = useColors();

  const { t } = useTranslation();
  const [pairId, uid] = useStatusScope() ?? [];
  const snapshot = usePresence(uid, pairId);
  const receipt = useReceipt(pairId, uid);
  const typing = useContext(TypingSetting);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!uid || !pairId) return null;
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setFailed(false);
    try { await fn(); } catch { setFailed(true); } finally { setBusy(false); }
  };
  const setting = (key: keyof PresencePrefs, label: string) => <View key={key} style={settingRow}>
    <Body style={{ flex: 1 }}>{t(label)}</Body>
    <Switch accessibilityLabel={t(label)} disabled={busy || !snapshot?.data} value={Boolean(snapshot?.data?.[key])}
      onValueChange={value => void run(() => setPresencePreference(uid, pairId, key, value))} />
  </View>;
  return <View style={{ backgroundColor: C.white, borderColor: C.line, borderWidth: 1, borderRadius: 21, gap: 9, padding: 19 }}>
    <Heading size={23}>{t("Sohbet gizliliği")}</Heading>
    <Body muted>{t("Çevrimiçi durumunu ve son görülmeni yalnızca eşleştiğin kişi görebilir.")}</Body>
    {setting('online_enabled', 'Çevrimiçi durumumu göster')}
    {setting('last_seen_enabled', 'Son görülmemi göster')}
    <View style={settingRow}>
      <Body style={{ flex: 1 }}>{t("Yazıyor göstergemi paylaş")}</Body>
      <Switch accessibilityLabel={t("Yazıyor göstergemi paylaş")} disabled={busy} value={typing.enabled}
        onValueChange={value => void run(() => typing.set(value))} />
    </View>
    <Body muted>{t("Yazıyor bilgisi yalnızca açık sohbette görünür ve bildirim göndermez. Bu ayar cihaza özeldir.")}</Body>
    <View style={settingRow}>
      <Body style={{ flex: 1 }}>{t("Okundu bilgisini paylaş")}</Body>
      <Switch accessibilityLabel={t("Okundu bilgisini paylaş")} disabled={busy || !receipt} value={receipt?.enabled === true}
        onValueChange={value => void run(() => setReceiptPref(pairId, uid, value))} />
    </View>
    {(failed || snapshot?.failed) && <Body style={{ color: C.pink }}>{t("Sohbet gizlilik ayarı doğrulanamadı.")}</Body>}
  </View>;
}
const settingRow = { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 } as const;

export function useChatStatus(inChat: boolean) {
  const [pairId, uid, peer] = useStatusScope() ?? [];
  const foreground = useForeground();
  const [focused, setFocused] = useState(false);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  const enabled = inChat && foreground && focused && Boolean(pairId && uid && peer);
  const [clock, setClock] = useState(() => Date.now());
  const { data } = usePresence(enabled ? peer : undefined, enabled ? pairId : undefined, true, setClock) ?? {};
  const [signal, setSignal] = useState<{ key: string; at: number }>();
  const watchKey = enabled ? JSON.stringify([pairId, peer]) : undefined;
  const received = watchKey && signal?.key === watchKey ? signal.at : null;
  useEffect(() => {
    if (!watchKey || !pairId || !peer) return;
    let live = true;
    const unsubscribe = watchTyping(pairId, peer, at => {
      if (live) { setClock(Date.now()); setSignal(at === null ? undefined : { key: watchKey, at }); }
    });
    return () => { live = false; unsubscribe(); setSignal(old => old?.key === watchKey ? undefined : old); };
  }, [watchKey, pairId, peer]);
  const stamp = data?.signalMs;
  useEffect(() => {
    if (!enabled || (stamp == null && received === null)) return;
    const now = Date.now();
    const dates = [stamp == null ? 0 : stamp + PRESENCE_LEASE_MS, received === null ? 0 : received + TYPING_EXPIRY_MS];
    const timers = dates.filter(when => when > now).map(when => setTimeout(() => setClock(Date.now()), when - now + 15));
    if (clock < now - 30_000 || (stamp != null && clock < stamp - 10_000) || (received !== null && clock < received - 1_000)) {
      timers.push(setTimeout(() => setClock(Date.now()), 0));
    }
    if (stamp != null) timers.push(setTimeout(() => setClock(Date.now()), 30_000));
    return () => timers.forEach(clearTimeout);
  }, [enabled, stamp, received, clock]);
  const { t, language } = useTranslation();
  if (!enabled) return { label: null, typing: false };
  const typing = typingActive(received, clock);
  const label = presenceLabel(data, clock);
  return { typing, label: label?.kind === 'online' ? t("Çevrimiçi")
    : label?.kind === 'lastSeen' ? t("Son görülme: {0}", relativeTime(new Date(label.at).toISOString(), clock, language)) : null };
}

export function useTypingEmitter() {
  const [pairId, uid] = useStatusScope() ?? [];
  const { enabled } = useContext(TypingSetting);
  const state = useRef<{ note: (active: boolean) => void; stop: () => void } | null>(null);
  useFocusEffect(useCallback(() => {
    if (!pairId || !uid || !enabled) return;
    const session = Crypto.randomUUID();
    let active = false, last = 0, sent = false;
    let idle: ReturnType<typeof setTimeout> | undefined;
    let outbox = Promise.resolve();
    const isTyping = () => active && AppState.currentState === 'active';
    const stop = () => {
      active = false; clearTimeout(idle);
      // Debounce intermittent input so pauses don't reset the sender's rate limit.
      if (sent) { sent = false; outbox = outbox.then(() => stopTyping(pairId, uid, session, isTyping)).catch(() => {}); }
    };
    state.current = { stop, note: value => {
      if (!value || AppState.currentState !== 'active') { stop(); return; }
      active = true; clearTimeout(idle); idle = setTimeout(stop, TYPING_IDLE_MS);
      if (Date.now() - last < TYPING_SEND_MS) return;
      last = Date.now(); sent = true;
      outbox = outbox.then(() => updateTyping(pairId, uid, session, isTyping)).catch(() => {});
    } };
    const listener = AppState.addEventListener('change', next => { if (next !== 'active') stop(); });
    return () => { stop(); listener.remove(); state.current = null; };
  }, [pairId, uid, enabled]));
  return { note: (active: boolean) => state.current?.note(active), stop: () => state.current?.stop() };
}

function useReceipt(pairId: string | undefined, uid: string | undefined) {
  const key = pairId && uid ? JSON.stringify([pairId, uid]) : undefined;
  const [snapshot, setSnapshot] = useState<{ key: string; value: Receipt | undefined }>();
  useEffect(() => {
    if (!key || !pairId || !uid) return;
    let live = true;
    const unsubscribe = watchReceipt(pairId, uid, value => { if (live) setSnapshot({ key, value }); });
    return () => { live = false; unsubscribe(); setSnapshot(old => old?.key === key ? undefined : old); };
  }, [key, pairId, uid]);
  return snapshot?.key === key ? snapshot?.value : undefined;
}

export function useChatReceipts(messages: readonly Message[], chatVisible=true) {
  const [pairId, uid, peer] = useStatusScope() ?? [];
  const foreground = useForeground();
  const [focused, setFocused] = useState(false);
  const focusedNow = useRef(false);
  useFocusEffect(useCallback(() => {
    focusedNow.current = true; setFocused(true);
    return () => { focusedNow.current = false; setFocused(false); };
  }, []));
  const watchEnabled = foreground && focused;
  const enabled=watchEnabled&&chatVisible;
  const own = useReceipt(watchEnabled ? pairId : undefined, watchEnabled ? uid : undefined);
  const sharing = own?.enabled === true, publishedId = own?.messageId, publishedAt = own?.createdAt;
  const partner = useReceipt(watchEnabled ? pairId : undefined, watchEnabled ? peer : undefined);
  const viewport = useRef<Viewport | undefined>(undefined);
  const viewportHeight = useRef(0);
  const contentHeight = useRef<number | undefined>(undefined);
  const positions = useRef(new Map<string, RowBounds>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastWrite = useRef(0);
  const activeGeneration = useRef(0);
  const lastAttempt = useRef<string | undefined>(undefined);
  const schedule = useCallback(() => {
    clearTimeout(timer.current);
    if (!sharing) { lastAttempt.current = undefined; return; }
    if (!pairId || !uid || !enabled || !focusedNow.current || AppState.currentState !== 'active') return;
    const getCandidate = () => chooseVisibleIncoming(messages, uid, viewport.current, positions.current, candidate =>
      candidate.sync?.fresh !== false && (!deliveryEnabled ||
        (candidate.id !== publishedId && !own?.history?.includes(candidate.id))));
    const initial = getCandidate();
    if (!initial || initial.id === publishedId || initial.id === lastAttempt.current ||
        (!deliveryEnabled && publishedAt && initial.created_at < publishedAt)) return;
    const generation = activeGeneration.current;
    const stillVisible = () => focusedNow.current && AppState.currentState === 'active' &&
      activeGeneration.current === generation && initial.id === getCandidate()?.id;
    timer.current = setTimeout(() => {
      if (!stillVisible()) return;
      lastWrite.current = Date.now();
      lastAttempt.current = initial.id;
      void confirmVisibleReceipt(pairId, uid, initial.id, initial.created_at, stillVisible).catch(() => {
        if (lastAttempt.current === initial.id) lastAttempt.current = undefined;
      });
    }, Math.max(READ_DWELL_MS, READ_THROTTLE_MS - (Date.now() - lastWrite.current)));
  }, [pairId, uid, enabled, sharing, publishedId, publishedAt, own?.history, messages]);

  useEffect(() => {
    const generation = ++activeGeneration.current;
    schedule();
    return () => { activeGeneration.current = generation + 1; clearTimeout(timer.current); };
  }, [schedule]);

  const onLayout = useCallback((id: string, y: number, height: number) => {
    positions.current.set(id, { y, height }); schedule();
  }, [schedule]);

  return {
    outgoingId: partner?.enabled ? partner.messageId : undefined,
    outgoingHistory: partner?.enabled ? partner.history : undefined,
    onLayout,
    scrolling: (y: number, height: number) => {
      viewportHeight.current = height;
      viewport.current = { y, height };
      schedule();
    },
    resize: (height: number) => {
      viewportHeight.current = height;
      if (viewport.current) viewport.current = { ...viewport.current, height };
      else if (contentHeight.current && contentHeight.current <= height) viewport.current = { y: 0, height };
      schedule();
    },
    contentChanged: (height: number) => {
      contentHeight.current = height;
      // A non-scrollable chat is already at y=0; otherwise wait for an actual scroll measurement.
      // Automatic scroll-to-end after layout must not briefly mark hidden messages at y=0.
      viewport.current = viewportHeight.current > 0 && height <= viewportHeight.current
        ? { y: 0, height: viewportHeight.current } : undefined;
      schedule();
    },
  };
}
