import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useApp } from '../store';
import { useTranslation } from '../i18n/provider';
import { installChatPushForegroundHandler, refreshChatPush, supportsChatPush } from '../lib/chatPushDevice';

export function ChatPushLifecycle() {
  const app = useApp();
  const { language } = useTranslation();
  const router = useRouter();
  const uid = app.preview ? undefined : app.session?.user.id;
  const paired = !!(uid && app.session?.user.emailVerified && app.data.members.length === 2 && app.coupleId);
  const latest = useRef({ paired, uid, ready: app.ready });
  useEffect(() => { latest.current = { paired, uid, ready: app.ready }; }, [paired, uid, app.ready]);
  const pending = useRef(false);

  useEffect(() => {
    if (!supportsChatPush) return;
    installChatPushForegroundHandler(() => latest.current.paired);
    const handleResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER ||
          response.notification.request.content.data?.type !== 'chat-message') return;
      pending.current = true;
      Notifications.clearLastNotificationResponse();
      if (latest.current.paired) { pending.current = false; router.replace('/chat'); }
      else if (latest.current.ready && !latest.current.uid) pending.current = false;
    };
    const listener = Notifications.addNotificationResponseReceivedListener(handleResponse);
    handleResponse(Notifications.getLastNotificationResponse());
    return () => listener.remove();
  }, [router]);

  useEffect(() => {
    if (!supportsChatPush || !pending.current) return;
    if (paired) { pending.current = false; router.replace('/chat'); }
    else if (app.ready && !uid) pending.current = false;
  }, [paired, app.ready, uid, router]);

  useEffect(() => {
    if (!supportsChatPush || !paired || !uid || !app.coupleId) return;
    const pairId = app.coupleId;
    const renew = () => { void refreshChatPush(uid, pairId, language).catch(() => {}); };
    renew();
    const state = AppState.addEventListener('change', value => { if (value === 'active') renew(); });
    const token = Notifications.addPushTokenListener(renew);
    return () => { state.remove(); token.remove(); };
  }, [paired, uid, app.coupleId, language]);

  return null;
}
