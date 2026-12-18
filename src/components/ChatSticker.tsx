import { useColors } from './AppearanceProvider';
import type { ThemeColors } from '../lib/themePreferences';
import React, { memo, useMemo, useRef, useState } from 'react';
import { FlatList, Image, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Clock3, Plus, Search } from 'lucide-react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { type ChatSticker, type StickerMood, type StickerCharacter, chatStickers, chatSticker, findStickers, stickerCategory, stickerHasText, stickerLabel } from '../lib/chatStickers';
import { illustratedStickerImages } from '../lib/illustratedStickerImages';
import { useTranslation } from '../i18n/provider';
import { finishStickerPanelDrag, isStickerPanelDrag, stickerPanelDragHeight, stickerPanelHeights, type StickerPanelMode } from '../lib/chatComposerGesture';

const ink = '#322B29', rose = '#DB607E';
const heart = 'M0 4 C0 -4 10 -7 15 0 C20 -7 30 -4 30 4 C30 13 15 21 15 21 S0 13 0 4';
const star = 'M0 -9 Q1 -1 9 0 Q1 1 0 9 Q-1 1 -9 0 Q-1 -1 0 -9Z';
const extraMoodBadge: Partial<Record<StickerMood,[string,string]>> = {
  'smile':['#A88654','M1 8q8 15 16 0m-12-2h.1m8 0h.1'],
  'rofl':['#B47975','M2 12a7 7 0 1 1 12 5M2 5l5 3m1-6 3 5m6 1 3 4'],
  'tease':['#BA7A9D','M1 8l6 2-5 3m9-5 6 2-5 3m-6 3q4 7 8 0'],
  'sad':['#7A90A8','M3 17q6-10 12 0M6 6h.1m7 0h.1'],
  'happy':['#C8935A','M9 1v17M1 10h16M3 4l13 13m0-13L3 17'],
  'angry':['#D97663','M0 13h16M4 4l9 17m0-17L4 21'],
  'embarrassed':['#C77A96','M1 9Q8 24 15 9M5 10V4m6 6V4'],
  'proud':['#8F7750','M0 4l4 7 4-7 4 7 4-7-2 14H2Z'],
  'relieved':['#688F93','M1 6h10q7 0 5 5m-15 3h9m-9 5h6'],
  'thankful':['#AD728B','M8 20C-7 11 1 2 8 9c7-7 15 2 0 11Z'],
  'sorry':['#8D7CB2','M2 18l6-14 6 14M5 13h6'],
  'confused':['#A78056','M3 7c0-7 13-7 13 0 0 5-8 5-8 9m0 5h.1'],
  'nervous':['#638D9E','M8 3c6 7 11 17 0 17S2 10 8 3Z'],
  'hungry':['#A77A56','M2 4v7q4 4 8 0V4M6 4v17m8 0V4l4 9h-4'],
  'bored':['#75819F','M2 12h.1m7 0h.1m7 0h.1'],
  'celebrate':['#A98459','M1 19L7 3l10 13-16 3Zm12-14 4-3m1 8 3-1'],
  'good-morning':['#BC9652','M1 18h17M5 15a5 5 0 1 1 10 0M10 2V0M2 6L0 4m18 2 2-2'],
  'clap':['#9B7EA5','M2 16l4 5 9-10m-13 0 4 4 9-10m1-1 3-3'],
  'thinking':['#6E9291','M1 17h.1m5-4h.1m5-2a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'],
};
function Face({ rex, mood }: { rex: boolean; mood: StickerMood }) {
  const shy = mood === 'miss' || mood === 'cry' || mood === 'sorry' || mood === 'embarrassed' || mood === 'nervous';
  const close = mood === 'laugh' || mood === 'sleep' || mood === 'love' || mood === 'hug' || mood === 'relieved' || mood === 'thankful';
  const eyes = rex ? [43,65] : [41,63];
  return <>
    {rex ? <>
      <Path d="M16 67Q3 68 1 50Q12 58 20 57M23 32Q11 14 29 18Q24 5 41 10Q47 -3 56 12Q66 2 74 17" fill="#4D7853" stroke={ink} strokeWidth={3.8} strokeLinejoin="round"/>
      <Path d="M19 57C19 43 19 15 46 12C66 8 87 20 91 36C96 55 78 66 62 66L60 81Q61 89 49 90H29Q18 90 20 80Z" fill="#9EC75A" stroke={ink} strokeWidth={4}/>
      <Path d="M29 35Q34 17 58 19" fill="none" stroke="#C6DF83" strokeWidth={4} strokeLinecap="round"/>
      <Circle cx="82" cy="35" r="1.7" fill={ink}/>
      <Path d="M27 70Q39 66 42 73Q39 82 30 80" fill="#8DB74C" stroke={ink} strokeWidth={3.5} strokeLinecap="round"/>
    </> : <>
      <Circle cx="24" cy="23" r="17" fill="#C49361" stroke={ink} strokeWidth={4}/><Circle cx="79" cy="22" r="17" fill="#C49361" stroke={ink} strokeWidth={4}/>
      <Circle cx="24" cy="24" r="8" fill="#F2CEA4"/><Circle cx="79" cy="23" r="8" fill="#F2CEA4"/>
      <Path d="M31 62Q13 70 23 85Q32 93 51 91Q72 93 81 83Q87 73 71 62" fill="#BE8C5C" stroke={ink} strokeWidth={4}/>
      <Ellipse cx="52" cy="44" rx="36" ry="29" fill="#D9AA76" stroke={ink} strokeWidth={4}/>
      <Path d="M40 17L53 10L52 16L64 12" fill="none" stroke={ink} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"/>
      <Ellipse cx="52" cy="55" rx="17" ry="12" fill="#F0D4AB"/>
      <Path d="M46 53Q52 47 58 53Q56 58 52 58Q48 57 46 53" fill={ink}/>
      <Path d="M51 78L39 74L40 84L51 80L63 84L64 74Z" fill="#85524C" stroke={ink} strokeWidth={2}/>
    </>}
    {eyes.map((x,i) => mood === 'love'
      ? <Path key={x} d={heart} transform={`translate(${x-5} 39) scale(.36)`} fill={rose}/>
      : close || (mood === 'wink' && i === 1)
        ? <Path key={x} d={`M${x-5} 43q5 ${mood === 'sleep' ? 5 : -7} 10 0`} fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round"/>
        : <G key={x}>
          {mood === 'eye-roll' || mood === 'shock' ? <Ellipse cx={x} cy={43} rx={5.6} ry={6.5} fill="#FFF7E4"/> : null}
          <Ellipse cx={mood === 'peek' ? x+2 : x} cy={mood === 'eye-roll' ? 40 : 43} rx={mood === 'shock' ? 2.3 : 3.1} ry={mood === 'shock' ? 3 : 4.2} fill={ink}/>
          {shy || mood === 'pout' || mood === 'angry' || mood === 'thinking' ? <Path d={`M${x-5} 37l9 ${i === 0 ? (shy ? -3 : 4) : (shy ? 3 : -4)}`} stroke={ink} strokeWidth={2} strokeLinecap="round"/> : null}
        </G>)}
    <Ellipse cx={rex ? 32 : 27} cy={52} rx={5} ry={2.7} fill={rose} opacity={.54}/><Ellipse cx={rex ? 74 : 77} cy={51} rx={5} ry={2.7} fill={rose} opacity={.54}/>
    <G translateX={rex ? 56 : 52} translateY={rex ? 55 : 61}>
      {mood === 'shock' || mood === 'cry' ? <Ellipse cx={1} cy={0} rx={4.3} ry={mood === 'cry' ? 4.5 : 6} fill={ink}/>
        : mood === 'laugh' || mood === 'party' || (rex && mood !== 'pout' && mood !== 'miss' && mood !== 'eye-roll' && mood !== 'sleep') ? <>
          <Path d="M-10 -2Q1 1 12 -3Q7 11 0 10Q-7 9 -10 -2Z" fill={ink}/>
          {rex && <Path d="M-8 -1L-4 4L0 0L4 4L9 -1Z" fill="#FFF5D4"/>}
        </> : <Path d={mood === 'pout' || mood === 'miss' ? 'M-6 2q6 -5 12 0' : 'M-6 -1q6 6 12 -1'} stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round"/>}
    </G>
    {mood === 'cry' && <Path d="M36 48q-9 11 -1 12q8 -1 1 -12M68 48q-9 11 -1 12q8 -1 1 -12" fill="#6BBBDD"/>}
  </>;
}

export const StickerArt = memo(function StickerArt({ sticker, size, label }: { sticker: ChatSticker; size: number; label?: string }) {
  const original = illustratedStickerImages[sticker.id];
  if (original) return <Image source={original} accessibilityLabel={label} accessible={!!label} resizeMode="contain" style={{width:size,height:size}} />;
  const { mood, character } = sticker;
  const badge = extraMoodBadge[mood];
  return <Svg width={size} height={size} viewBox="0 0 120 112" accessible={!!label} accessibilityLabel={label}>
    {character === 'duo' ? <>
      <G translateX={0} translateY={35} scale={.66}><Face rex mood={mood} /></G>
      <G translateX={54} translateY={32} scale={.66}><Face rex={false} mood={mood} /></G>
      {mood === 'high-five' ? <Path d={star} transform="translate(62 25) scale(1.6)" fill="#EBAB42"/>
        : <Path d={heart} transform="translate(44 8)" fill={rose}/>}
      {mood === 'high-five' && <Path d="M46 78q7 -4 11 -15m17 15q-7 -4 -12 -15" fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round"/>}
    </> : <>
      <G translateX={character === 'rex' ? 14 : 8} translateY={16} rotate={mood === 'eye-roll' ? -8 : mood === 'miss' ? 7 : 0} origin="52,54"><Face rex={character === 'rex'} mood={mood} /></G>
      {badge && <G translateX={87} translateY={3}>
        <Circle cx={12} cy={12} r={12} fill={badge[0]} />
        <Path d={badge[1]} transform="translate(3 2) scale(.85)" fill="none" stroke="white" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </G>}
      {(mood === 'love' || mood === 'miss') && <Path d={heart} transform={mood === 'love' ? 'translate(90 4) scale(.7)' : 'translate(92 69) scale(.65)'} fill={mood === 'love' ? rose : '#B37FAD'}/>}
      {mood === 'party' && <><Path d="M49 31L64 6L77 33Z" fill="#AC7EBA" stroke={ink} strokeWidth={2}/><Path d="M12 29l5 -7m85 5l6 8m-92 43l-8 3m91 -12l8 1" stroke="#F3A255" strokeWidth={3} strokeLinecap="round"/><Circle cx="66" cy="5" r="4" fill="#F3A255"/></>}
      {mood === 'pout' && <Path d="M105 31v-8l-7 2m6 8l6 -1 2 -8" fill="none" stroke={rose} strokeWidth={2.8} strokeLinecap="round"/>}
      {mood === 'sleep' && <Path d="M91 10h8l-8 9h9m4 -16h10l-10 10h10" fill="none" stroke="#9779B5" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"/>}
      {mood === 'okay' && <><Circle cx="99" cy="86" r="13" fill="#597B68"/><Path d="M93 86l4 4 7 -9" stroke="white" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round"/></>}
      {mood === 'wink' && <Path d={star} transform="translate(96 37)" fill="#E4A84B"/>}
      {mood === 'laugh' && <Path d="M16 39l5 5m-8 3l7 3m79 -19l-3 7m12 -3l-6 6" stroke="#D79E55" strokeWidth={2.7} strokeLinecap="round"/>}
      {mood === 'shock' && <Path d="M100 14l2 11m1 4v1" stroke={rose} strokeWidth={3.7} strokeLinecap="round"/>}
      {mood === 'peek' && <Path d="M24 93Q58 87 93 93V104H24Z" fill="#CFBBCC" stroke={ink} strokeWidth={2}/>}
    </>}
  </Svg>;
});

const tabs = [
  ['all','Tümü','All','Alle'],
  ['affection','Sevgi','Love','Liebe'],
  ['fun','Komik','Funny','Lustig'],
  ['trip','Trip','Playful pout','Schmollen'],
  ['reaction','Tepkiler','Reactions','Reaktionen'],
  ['sad','Üzgün','Sad','Traurig'],
  ['daily','Günlük','Everyday','Alltag'],
  ['written','Yazılı','With text','Mit Text'],
] as const;
const characters = [
  ['all','Tüm karakterler','All characters','Alle Figuren'],
  ['rex','Rex','Rex','Rex'],['teddy','Teddy','Teddy','Teddy'],['duo','İkisi birlikte','Both','Zusammen'],
] as const;
type Source = 'recent' | 'official' | 'mine';
type Row = { id:string; heading:string } | { id:string; stickers:readonly ChatSticker[] };
function rowsFor(group:string, stickers:readonly ChatSticker[], columns:number): Row[] {
  return Array.from({length:Math.ceil(stickers.length/columns)},(_,i)=>({
    id:group+'-'+i, stickers:stickers.slice(i*columns,(i+1)*columns),
  }));
}
export default function StickerPanel({ recent, busy, onPick, personal, keyboardHeight, onDismiss }: {
  recent:readonly string[]; busy:boolean; onPick:(sticker:ChatSticker)=>void;
  keyboardHeight?:number; onDismiss?:()=>void;
  personal?:(options:{recentOnly:boolean;query:string;createRequest:number})=>React.ReactNode;
}) {
  const C = useColors(), styles = makestyles(C);
  const { language } = useTranslation();
  const locale = language === 'de' ? 2 : language === 'en' ? 1 : 0;
  const { width, height } = useWindowDimensions();
  const [source,setSource] = useState<Source>('official');
  const [tab,setTab] = useState<typeof tabs[number][0]>('all');
  const [character,setCharacter] = useState<StickerCharacter|'all'>('all');
  const [query,setQuery] = useState('');
  const queryInput = useRef<React.ElementRef<typeof TextInput>>(null);
  const searching = Boolean(query.trim());
  const columns = width >= 650 ? 7 : width >= 370 ? 5 : 4;
  const [mode,setMode] = useState<StickerPanelMode>('compact');
  const [dragHeight,setDragHeight] = useState<number>();
  const [createRequest,setCreateRequest] = useState(0);
  const heights = useMemo(()=>stickerPanelHeights(height,keyboardHeight),[height,keyboardHeight]);
  const panelEdge = useMemo(()=>PanResponder.create({
    onMoveShouldSetPanResponderCapture:(_,gesture)=>isStickerPanelDrag(gesture),
    onPanResponderMove:(_,gesture)=>setDragHeight(stickerPanelDragHeight(mode,gesture.dy,heights)),
    onPanResponderRelease:(_,gesture)=>{
      setDragHeight(undefined);
      const next=finishStickerPanelDrag(mode,gesture.dy,heights);
      if (next==='dismiss') onDismiss?.(); else setMode(next);
    },
    onPanResponderTerminate:()=>setDragHeight(undefined),
  }),[heights,mode,onDismiss]);
  const resizeActions = [
    {name:'expand',label:['Paneli büyüt','Expand panel','Auswahl vergrößern'][locale]},
    {name:'collapse',label:['Paneli küçült veya kapat','Shrink or close panel','Auswahl verkleinern oder schließen'][locale]},
  ];
  const searchLabel = ['Çıkartma ara','Search stickers','Sticker suchen'][locale];
  const rows = useMemo(() => {
    if (source==='recent') return rowsFor('recent',recent.flatMap(id=>chatSticker(id)??[]),columns);
    if (source==='mine') return [];
    const matches = searching ? findStickers(query,character) : chatStickers.filter(s=>character==='all'||s.character===character);
    if (tab==='written') return rowsFor('written',matches.filter(stickerHasText),columns);
    if (tab!=='all') return rowsFor(tab,matches.filter(s=>stickerCategory(s)===tab),columns);
    if (searching) return rowsFor('search',matches,columns);
    return tabs.slice(1,-1).flatMap(([id,...labels])=>{
      const group=matches.filter(s=>stickerCategory(s)===id);
      return group.length ? [{id,heading:labels[locale]},...rowsFor(id,group,columns)] : [];
    });
  },[source,recent,columns,tab,query,character,searching,locale]);
  const sources = [
    ['recent','Son kullanılanlar','Recents','Zuletzt verwendet'],
    ['official','Rex & Teddy','Rex & Teddy','Rex & Teddy'],
    ['mine','Benimkiler','My stickers','Meine Sticker'],
  ] as const;
  return <View testID="chat-sticker-panel" style={[styles.panel,{height:dragHeight??heights[mode]}]}>
    {/* Resize from the existing top row; only this row claims vertical drags. */}
    <View style={styles.sourceRow} {...panelEdge.panHandlers} testID="chat-sticker-top-edge">
    <View accessibilityRole="tablist" style={styles.tabs}>
      {sources.filter(([id])=>id!=='mine'||personal).map(([id,...labels])=>
        <Pressable key={id} testID={id==='recent'?'chat-sticker-tab-recent':'chat-sticker-source-'+id}
          onPress={()=>{setQuery('');setSource(id);setCreateRequest(0);}}
          accessibilityRole="tab" accessibilityState={{selected:id===source}} accessibilityLabel={labels[locale]}
          accessibilityActions={id===source ? resizeActions : undefined}
          onAccessibilityAction={id===source ? event=>{
            if(event.nativeEvent.actionName==='expand') setMode('expanded');
            if(event.nativeEvent.actionName==='collapse') {
              if(mode==='expanded') setMode('compact'); else onDismiss?.();
            }
          } : undefined}
          style={[styles.tab,id===source&&styles.selected]}>
          {id==='recent'? <Clock3 size={21} color={C.ink}/> : <Text style={styles.tabText}>{labels[locale]}</Text>}
        </Pressable>)}
    </View>
    {personal && <Pressable testID="chat-sticker-create-shortcut" accessibilityRole="button" disabled={busy}
      accessibilityLabel={['Çıkartma oluştur','Create sticker','Sticker erstellen'][locale]}
      onPress={()=>{setQuery('');setSource('mine');setCreateRequest(n=>n+1);}} style={styles.createShortcut}>
      <Plus color={C.pink} size={20}/>
    </Pressable>}
    </View>
    {source==='recent' ? <Text accessibilityRole="header" style={styles.packTitle}>{sources[0][locale+1]}</Text> :
      <View style={styles.search}>
        <Pressable accessibilityRole="button" accessibilityLabel={searchLabel} onPress={()=>queryInput.current?.focus()} style={styles.searchButton}>
          <Search size={16} color={C.muted}/>
        </Pressable>
        <TextInput ref={queryInput} returnKeyType="search" testID="chat-sticker-search" style={styles.query} accessibilityLabel={searchLabel} placeholder={searchLabel}
          placeholderTextColor={C.muted} value={query} onChangeText={value=>{setQuery(value);if(source==='official')setTab('all');}}
          autoCapitalize="none" autoCorrect={false} maxLength={80}/>
      </View>}
    {source==='official' && <>
      <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} style={styles.filterStrip} contentContainerStyle={styles.tabs}>
        {characters.map(([id,...labels])=><Pressable key={id} testID={'chat-sticker-character-'+id}
          onPress={()=>setCharacter(id)} accessibilityRole="tab" accessibilityState={{selected:id===character}}
          style={[styles.tab,id===character&&styles.selected]}><Text style={styles.tabText}>{labels[locale]}</Text></Pressable>)}
      </ScrollView>
      <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} style={styles.filterStrip} contentContainerStyle={styles.tabs}>
        {tabs.map(([id,...labels])=><Pressable key={id} testID={'chat-sticker-tab-'+id} onPress={()=>setTab(id)}
          accessibilityRole="tab" accessibilityState={{selected:id===tab}} style={[styles.tab,id===tab&&styles.selected]}>
          <Text style={styles.tabText}>{labels[locale]}</Text>
        </Pressable>)}
      </ScrollView>
    </>}
    {source==='recent'&& <Text accessibilityRole="header" style={styles.packTitle}>Rex &amp; Teddy</Text>}
    {source!=='mine' && <FlatList key={source+':'+tab+':'+character} keyboardShouldPersistTaps="always" style={source==='recent' ? styles.recents : styles.grid}
      data={rows} keyExtractor={row=>row.id} initialNumToRender={6} maxToRenderPerBatch={5} windowSize={5}
      ListEmptyComponent={<Text style={styles.empty}>{source==='recent'
        ? ['Gönderdiğin çıkartmalar burada görünür.','Sent stickers will appear here.','Hier erscheinen gesendete Sticker.'][locale]
        : ['Sonuç yok','No stickers found','Keine Sticker gefunden'][locale]}</Text>}
      renderItem={({item:row})=>'heading' in row ? <Text accessibilityRole="header" style={styles.packTitle}>{row.heading}</Text>
        : <View style={styles.tabs}>{row.stickers.map(sticker=><Pressable key={sticker.id} testID={'chat-sticker-'+sticker.id}
          accessibilityRole="button" accessibilityLabel={stickerLabel(sticker,language)} accessibilityState={{disabled:busy}}
          disabled={busy} onPress={()=>onPick(sticker)}
          style={({pressed})=>[styles.cell,{width:`${(100-2*columns)/columns}%`},pressed&&styles.selected]}>
          <StickerArt sticker={sticker} size={54}/>
        </Pressable>)}</View>}/>}
    {source!=='official' && personal && <View style={styles.grid}>{personal({recentOnly:source==='recent',query:source==='mine'?query:'',createRequest:source==='mine'?createRequest:0})}</View>}
  </View>;
}
const makestyles = (C:ThemeColors) => StyleSheet.create({
  panel:{paddingHorizontal:6,gap:2,flexShrink:1,overflow:'hidden',backgroundColor:C.white,
    borderTopLeftRadius:18,borderTopRightRadius:18,borderColor:C.line,borderTopWidth:1},
  sourceRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:3,flexShrink:0},
  createShortcut:{minWidth:42,minHeight:38,borderRadius:10,alignItems:'center',justifyContent:'center',backgroundColor:C.pale},
  filterStrip:{flexGrow:0,flexShrink:0},
  grid:{flex:1,minHeight:0},
  recents:{flexShrink:1,maxHeight:104},
  packTitle:{color:C.ink,fontSize:13,fontWeight:'700',paddingVertical:3},
  search:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:10,backgroundColor:C.cream,borderRadius:10},
  searchButton:{minWidth:36,minHeight:36,alignItems:'center',justifyContent:'center'},
  query:{flex:1,minHeight:36,fontSize:14,color:C.ink},
  tabs:{flexDirection:'row',gap:3},
  tab:{minWidth:44,minHeight:34,borderRadius:10,justifyContent:'center',alignItems:'center',paddingHorizontal:8},
  tabText:{color:C.ink,fontSize:12,fontWeight:'600'},
  selected:{backgroundColor:C.pale},
  cell:{minHeight:50,borderRadius:9,alignItems:'center',justifyContent:'center'},
  empty:{color:C.muted,paddingVertical:10},
});
