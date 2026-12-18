import { profileLabel } from '../lib/chatDisplayName';
import { usePairProfiles } from './PairProfileProvider';
import { useColors } from './AppearanceProvider';
import type { ThemeColors } from '../lib/themePreferences';
import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { Image, Text, View, StyleSheet } from 'react-native';
import type { Member, Message } from '../types';
import { useTranslation } from '../i18n/provider';
import { pairAvatar, taskParticipants } from '../lib/pairAvatars';

const icons = { Rex: require('../../assets/pair-avatars/rex.png'), Teddy: require('../../assets/pair-avatars/teddy.png') };

// The sign staff is anchored to the raised paw in each transparent original.
const signPose={Rex:{paw:[181,150],sign:[220,155]},Teddy:{paw:[165,163],sign:[216,130]}} as const;

type MascotSign='notice'|'check'|'cross';

export function TaskProfileBadge({member,size=28,sign}: {member:Member;size?:number;sign?:MascotSign}) {
  const C=useColors();
  const custom=usePairProfiles().values[member.user_id];
  if(custom?.kind!=='photo') return <TaskMascot mascot={custom?.kind==='Rex'||custom?.kind==='Teddy'?custom.kind:pairAvatar(member)} size={size} sign={sign}/>;
  return <View style={{width:size,height:size,flexShrink:0}} accessible={false}>
    <PairAvatar member={member} size={size}/>
    {sign && <View style={{position:'absolute',bottom:-1,right:-1,minWidth:10,paddingHorizontal:1,
      borderRadius:6,backgroundColor:C.white,borderWidth:StyleSheet.hairlineWidth,borderColor:C.line}}>
      <Text style={{color:C.ink,fontSize:8,lineHeight:10,fontWeight:'700',textAlign:'center'}}>
        {sign==='notice'?'!':sign==='check'?'✓':'×'}
      </Text>
    </View>}
  </View>;
}


export function TaskMascot({ mascot, size=16, sign }: { mascot?: keyof typeof icons; size?: number; sign?: MascotSign }) {
  const C=useColors();
  if(!mascot)return null;
  const {paw:[px,py],sign:[x,y]}=signPose[mascot];
  return <View style={{width:size,height:size,flexShrink:0}} accessible={false}>
    <Image source={icons[mascot]} resizeMode="contain" style={{width:size,height:size}}/>
    {sign&&<View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={size} height={size} viewBox="0 0 256 256">
        <Line x1={px} y1={py} x2={x-4} y2={y+12} stroke={C.ink} strokeWidth={9} strokeLinecap="round"/>
        <Rect x={x-32} y={y-38} width={64} height={76} rx={14} fill={C.white} stroke={C.ink} strokeWidth={7}/>
        {sign==='notice'&&<>
          <Line x1={x} y1={y-18} x2={x} y2={y+3} stroke={C.ink} strokeWidth={10} strokeLinecap="round"/>
          <Circle cx={x} cy={y+19} r={5} fill={C.ink}/>
        </>}
        {sign==='check'&&<Path d={`M ${x-15} ${y} l 10 11 l 20 -25`} fill="none" stroke={C.ink} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round"/>}
        {sign==='cross'&&<Path d={`M ${x-13} ${y-13} l 26 26 M ${x+13} ${y-13} l -26 26`} stroke={C.ink} strokeWidth={9} strokeLinecap="round"/>}
      </Svg>
    </View>}
  </View>;
}

export function PairAvatar({ member, size = 24 }: { member: Member; size?: number }) {
  const C = useColors();
  const styles = makestyles(C);

  const custom = usePairProfiles().values[member.user_id];
  const avatar = custom?.kind === 'Rex' || custom?.kind === 'Teddy' ? custom.kind : pairAvatar(member);

  if (!avatar) return null;
  return <View accessible={false} style={[styles.badge, { width: size, height: size, borderRadius: size / 2 }]}>
    <Image source={custom?.kind === 'photo' ? { uri: 'data:image/jpeg;base64,' + custom.jpeg } : icons[avatar]}
      resizeMode={custom?.kind === 'photo' ? 'cover' : 'contain'} style={{ width: size - 4, height: size - 4, borderRadius: (size - 4) / 2 }} />
  </View>;
}

export function TaskPeople({ task, members, viewer }: { task: Message; members: readonly Member[]; viewer: string }) {
  const C = useColors();
  const styles = makestyles(C);

  const { t } = useTranslation();
  const { author, approvals, resolver } = taskParticipants(task, members);
  const {names,nickname}=usePairProfiles();
  const who = (member: Member) => profileLabel(member.user_id, viewer, names, nickname, t(member.user_id === viewer ? "Sen" : "Partnerin"));
  if (!author && !approvals.length) return null;
  return <View style={styles.groups}>
    {author && <View style={styles.row} accessible accessibilityLabel={t("Oluşturan:") + ' ' + who(author)}>
      <TaskProfileBadge member={author} size={28} sign={task.task_resolution==='withdrawn'?'cross':!task.completed_at&&!task.task_resolution?'notice':undefined}/><Text style={styles.label}>{t("Oluşturan:")} {who(author)}</Text>
    </View>}
    {task.task_resolution==='declined'&&resolver&&<View style={styles.row} accessible accessibilityLabel={t("Reddedildi")+' · '+who(resolver)}>
      <TaskProfileBadge member={resolver} size={28} sign="cross"/><Text style={styles.label}>{t("Reddedildi")} · {who(resolver)}</Text>
    </View>}
    {approvals.length > 0 && <View style={styles.row} accessible accessibilityLabel={t(task.completed_at ? "Tamamlayan:" : "Onaylayan:") + ' ' + approvals.map(x => who(x)).join(', ')}>
      <Text style={styles.label}>{approvals.length === 2 ? t("İkiniz de tamamladınız") : t(task.completed_at ? "Tamamlayan:" : "Onaylayan:")}</Text>
      {approvals.map(member => <View key={member.user_id} style={styles.row}>
        <TaskProfileBadge member={member} size={28} sign={task.completed_at&&!task.task_resolution?'check':undefined}/><Text style={styles.label}>{who(member)}</Text>
      </View>)}
    </View>}
  </View>;
}

const makestyles = (C: ThemeColors) => StyleSheet.create({
  badge: { backgroundColor: C.cream, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  groups: { gap: 5, marginVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  label: { fontSize: 11, color: C.ink },
});
