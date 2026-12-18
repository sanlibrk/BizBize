import { useRef, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowUpRight, Plus } from 'lucide-react-native';
import type { TaskScope } from '../../firebase/functions/src/task-policy';
import { errorSource } from '../i18n/translate';
import type { Member, Message } from '../types';
import { boardApprovals, taskBoardOrder, type TaskBoardSection } from '../lib/taskBoard';
import { useTranslation } from '../i18n/provider';
import { taskBoardLabels } from '../i18n/taskBoard';
import { useColors } from './AppearanceProvider';
import { TaskPeople } from './PairAvatar';
import { Body, Button, CloseRow } from './ui';

export function ChatTaskBoard({groups,members,viewer,peer,loaded,close,onCreate,onJump,actions}:{
  groups:Record<TaskBoardSection,Message[]>; members:readonly Member[];
  viewer:string; peer:string; loaded:ReadonlyMap<string,Message>;
  close:()=>void; onCreate:(body:string,scope:TaskScope)=>Promise<void>; onJump:(id:string)=>void; actions:(item:Message)=>ReactNode;
}) {
  const C=useColors(), {language,t}=useTranslation(), labels=taskBoardLabels(language);
  const [creating,setCreating]=useState(false);
  const [body,setBody]=useState('');
  const [scope,setScope]=useState<TaskScope>('partner');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const pending=useRef(false);
  const sections=taskBoardOrder.filter(key=>groups[key].length>0).map(key=>({key,data:groups[key]}));
  const back=()=>{
    if (pending.current) return;
    if (creating) { Keyboard.dismiss(); setCreating(false); setError(''); }
    else close();
  };
  const submit=async()=>{
    if (!body.trim() || pending.current) return;
    pending.current=true;
    setBusy(true);
    setError('');
    try {
      await onCreate(body.trim(),scope);
      Keyboard.dismiss();
      setBody('');
      setScope('partner');
      setCreating(false);
    } catch (cause) {
      setError(errorSource(cause, 'Mesaj gönderilemedi.'));
    } finally {
      pending.current=false;
      setBusy(false);
    }
  };
  return <Modal visible transparent animationType="fade" onRequestClose={back}>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={styles.backdrop}>
      <View accessibilityViewIsModal testID="chat-task-board" style={[styles.sheet,{backgroundColor:C.white}]}>
        <CloseRow title={creating?t("Görev gönder"):labels.title} close={back}/>
        {creating ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
          <View style={styles.scopes} accessibilityLabel={t("Görev türü")}>
            {(['partner','shared'] as const).map(option=><Pressable key={option} accessibilityRole="button"
              accessibilityState={{selected:option===scope,disabled:busy}} disabled={busy} onPress={()=>setScope(option)}
              style={[styles.scope,{borderColor:option===scope?C.pink:C.line,backgroundColor:option===scope?C.pale:C.white}]}>
              <Text style={{color:C.ink,fontWeight:'600'}}>{t(option==='partner'?"Sadece partnerim":"Ortak görev")}</Text>
            </Pressable>)}
          </View>
          <Body muted>{t(scope==='partner'?"Yalnız partnerin tamamlayabilir.":"İkinizin de onayı gerekir.")}</Body>
          <TextInput testID="chat-task-create-input" accessibilityLabel={t("Görev metni")} placeholder={t("Görevi yaz…")}
            placeholderTextColor={C.muted} value={body} editable={!busy} multiline maxLength={2000}
            onChangeText={setBody} style={[styles.input,{backgroundColor:C.cream,color:C.ink}]}/>
          {!!error && <Text accessibilityRole="alert" style={{color:C.pink}}>{t(error)}</Text>}
          <Button title={t("Gönder")} busy={busy} disabled={!body.trim()} onPress={()=>void submit()}/>
          <Button title={t("Vazgeç")} secondary disabled={busy} onPress={back}/>
        </ScrollView> : <>
          <Button title={t("Görev gönder")} icon={Plus} onPress={()=>setCreating(true)} />
        <SectionList<Message,{key:TaskBoardSection; data:Message[]}> sections={sections} keyExtractor={item=>item.id}
          stickySectionHeadersEnabled={false} keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Body muted>{labels.empty}</Body>}
          ListFooterComponent={groups.finished.length?<Text style={{color:C.muted,fontSize:12,paddingTop:8}}>{labels.loaded}</Text>:undefined}
          renderSectionHeader={({section})=><Text accessibilityRole="header" style={[styles.section,{color:C.ink}]}>
            {labels[section.key]} · {section.data.length}
          </Text>}
          renderItem={({item})=>{
            const approvals=boardApprovals(item,viewer,peer);
            return <View style={[styles.card,{backgroundColor:C.cream,borderColor:C.line}]}>
              <View style={styles.cardHeading}>
                <Text style={{color:C.pink,fontSize:12,fontWeight:'700'}}>
                  {t(item.task_scope==='shared'?'Ortak görev':item.author_id===viewer?'Partnerine görev':'Sana atanan görev')}
                </Text>
                {approvals!==undefined&&<Text style={{color:C.muted,fontSize:12}}>{labels.approvals(approvals)}</Text>}
              </View>
              <Body>{item.body}</Body>
              <TaskPeople task={item} members={members} viewer={viewer}/>
              {actions(item)}
              {loaded.has(item.id)&&<Pressable accessibilityRole="button" onPress={()=>onJump(item.id)} style={styles.jump}>
                <ArrowUpRight size={16} color={C.pink}/><Text style={{color:C.pink,flexShrink:1}}>{labels.jump}</Text>
              </Pressable>}
            </View>;
          }}/>
        </>}
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles=StyleSheet.create({
  backdrop:{flex:1,justifyContent:'center',padding:14,backgroundColor:'#0008'},
  sheet:{alignSelf:'center',width:'100%',maxWidth:620,height:'78%',borderRadius:22,padding:16},
  form:{gap:10,paddingTop:8,paddingBottom:12},
  scopes:{flexDirection:'row',flexWrap:'wrap',gap:7},
  scope:{minHeight:44,borderWidth:1,borderRadius:12,paddingHorizontal:12,justifyContent:'center'},
  input:{minHeight:64,maxHeight:140,fontSize:15,borderRadius:12,padding:10,textAlignVertical:'top'},
  section:{fontSize:15,fontWeight:'700',paddingVertical:9},
  card:{gap:5,borderWidth:StyleSheet.hairlineWidth,borderRadius:14,padding:12,marginBottom:8},
  cardHeading:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:6},
  jump:{minHeight:44,flexDirection:'row',alignItems:'center',gap:5},
});
