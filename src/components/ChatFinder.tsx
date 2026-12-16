import { useMemo,useState } from 'react';
import { FlatList, Keyboard, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Search, Star, X } from 'lucide-react-native';
import { finderFilters, findChatMessages, type FinderFilter } from '../lib/chatFinder';
import { messageSticker, stickerLabel } from '../lib/chatStickers';
import type { Message } from '../types';
import { useColors } from './AppearanceProvider';
import { useTranslation } from '../i18n/provider';

const labels=[
  ['Tümü','All','Alle'],['Yıldızlı','Starred','Markiert'],['Fotoğraflar','Photos','Fotos'],
  ['Sesler','Voice','Sprachnachrichten'],['Çıkartmalar','Stickers','Sticker'],['Bağlantılar','Links','Links'],
] as const;
export function ChatFinder({messages,pair,starred,onJump,onClose}:{
  messages:readonly Message[]; pair:string; starred:ReadonlySet<string>; onJump:(id:string)=>void; onClose:()=>void;
}) {
  const C=useColors(), {language}=useTranslation(), [filter,setFilter]=useState<FinderFilter>('all'), [query,setQuery]=useState('');
  const lang=language==='de'?2:language==='en'?1:0;
  const search=['Sohbette ara','Search chat','Chat durchsuchen'][lang];
  const results=useMemo(()=>findChatMessages(messages,pair,starred,filter,query),[messages,pair,starred,filter,query]);
  const explained=['Bu ekrana yüklenmiş mesajlarda arar. Yıldızlar sadece bu cihazda görünür.',
    'Searches messages loaded here. Stars are visible only on this device.',
    'Durchsucht geladene Nachrichten. Markierungen sind nur auf diesem Gerät sichtbar.'][lang];
  return <Modal animationType="fade" transparent onRequestClose={onClose}>
    <View accessibilityViewIsModal style={{flex:1,backgroundColor:'#0009',justifyContent:'center',padding:14}}>
      <View style={{alignSelf:'center',width:'100%',maxWidth:660,height:'75%',padding:15,borderRadius:22,backgroundColor:C.white,gap:7}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
          <Search color={C.pink} size={20}/>
          <Text accessibilityRole="header" style={{color:C.ink,fontSize:19,fontWeight:'700',flex:1}}>{search}</Text>
          <Pressable testID="chat-finder-close" accessibilityRole="button" accessibilityLabel={['Kapat','Close','Schließen'][lang]}
            onPress={onClose} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><X size={20} color={C.ink}/></Pressable>
        </View>
        <TextInput testID="chat-finder-query" value={query} onChangeText={setQuery} placeholder={search} accessibilityLabel={search}
          placeholderTextColor={C.muted} returnKeyType="search" maxLength={100} style={{color:C.ink,backgroundColor:C.cream,borderRadius:9,minHeight:44,paddingHorizontal:10}}/>
        <ScrollView horizontal keyboardShouldPersistTaps="handled" style={{flexGrow:0}} contentContainerStyle={{gap:5}}>
          {finderFilters.map((key,index)=><Pressable key={key} testID={'chat-finder-'+key} onPress={()=>setFilter(key)}
            accessibilityRole="tab" accessibilityState={{selected:filter===key}}
            style={{minHeight:44,justifyContent:'center',borderRadius:9,paddingHorizontal:9,backgroundColor:filter===key?C.pale:C.cream}}>
            <Text style={{color:C.ink,fontWeight:filter===key?'700':'400'}}>{labels[index][lang]}</Text>
          </Pressable>)}
        </ScrollView>
        <Text style={{color:C.muted,fontSize:12}}>{explained}</Text>
        <FlatList data={results} keyExtractor={item=>item.id} keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={{color:C.muted,paddingVertical:12}}>{['Sonuç bulunamadı.','No results.','Keine Ergebnisse.'][lang]}</Text>}
          renderItem={({item})=>{
            const sticker=messageSticker(item);
            return <Pressable accessibilityRole="button" testID="chat-finder-result" onPress={()=>{Keyboard.dismiss();onJump(item.id);}}
              style={{paddingVertical:11,minHeight:44,borderBottomWidth:1,borderBottomColor:C.line,flexDirection:'row',gap:7,alignItems:'center'}}>
              {starred.has(item.id)&&<Star size={15} color={C.pink}/>}
              <Text numberOfLines={2} style={{color:C.ink,flex:1}}>{sticker?stickerLabel(sticker,language):
                item.photo_sticker?labels[4][lang]:item.photo_bytes?labels[2][lang]:item.voice_bytes?labels[3][lang]:item.body}</Text>
            </Pressable>;
          }}/>
      </View>
    </View>
  </Modal>;
}
