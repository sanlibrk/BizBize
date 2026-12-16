import React from 'react';
import { Image, Text, View, StyleSheet } from 'react-native';
import type { Member, Message } from '../types';
import { useTranslation } from '../i18n/provider';
import { pairAvatar, taskParticipants } from '../lib/pairAvatars';
import { C } from './ui';

const icons = { Rex: require('../../assets/pair-avatars/rex.png'), Teddy: require('../../assets/pair-avatars/teddy.png') };

export function PairAvatar({ member, size = 24 }: { member: Member; size?: number }) {
  const avatar = pairAvatar(member);
  if (!avatar) return null;
  return <View accessible={false} style={[styles.badge, { width: size, height: size, borderRadius: size / 2 }]}>
    <Image source={icons[avatar]} resizeMode="contain" style={{ width: size - 4, height: size - 4 }} />
  </View>;
}

export function TaskPeople({ task, members, viewer }: { task: Message; members: readonly Member[]; viewer: string }) {
  const { t } = useTranslation();
  const { author, approvals } = taskParticipants(task, members);
  const who = (member: Member) => t(member.user_id === viewer ? "Sen" : "Partnerin");
  if (!author && !approvals.length) return null;
  return <View style={styles.groups}>
    {author && <View style={styles.row} accessible accessibilityLabel={t("Oluşturan:") + ' ' + who(author) + ' · ' + pairAvatar(author)}>
      <PairAvatar member={author} /><Text style={styles.label}>{t("Oluşturan:")} {who(author)}</Text>
    </View>}
    {approvals.length > 0 && <View style={styles.row} accessible accessibilityLabel={t(task.completed_at ? "Tamamlayan:" : "Onaylayan:") + ' ' + approvals.map(x => who(x) + ' · ' + pairAvatar(x)).join(', ')}>
      {approvals.map(member => <PairAvatar key={member.user_id} member={member} />)}
      <Text style={styles.label}>{approvals.length === 2 ? t("İkiniz de tamamladınız")
        : t(task.completed_at ? "Tamamlayan:" : "Onaylayan:") + ' ' + who(approvals[0])}</Text>
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  badge: { backgroundColor: '#F7F4F2', borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  groups: { gap: 5, marginVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  label: { fontSize: 11, color: '#564C4B' },
});
