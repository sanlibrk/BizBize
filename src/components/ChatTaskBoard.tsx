import type { ReactNode } from 'react';
import { Modal, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { ArrowUpRight } from 'lucide-react-native';
import type { Member, Message } from '../types';
import { boardApprovals, taskBoardOrder, type TaskBoardSection } from '../lib/taskBoard';
import { useTranslation } from '../i18n/provider';
import { taskBoardLabels } from '../i18n/taskBoard';
import { useColors } from './AppearanceProvider';
import { TaskPeople } from './PairAvatar';
import { Body, CloseRow } from './ui';

export function ChatTaskBoard({groups,members,viewer,peer,loaded,close,onJump,actions}:{
  groups:Record<TaskBoardSection,Message[]>; members:readonly Member[];
  viewer:string; peer:string; loaded:ReadonlyMap<string,Message>;
  close:()=>void; onJump:(id:string)=>void; actions:(item:Message)=>ReactNode;
}) {
  const C=useColors(), {language,t}=useTranslation(), labels=taskBoardLabels(language);
  const sections=taskBoardOrder.filter(key=>groups[key].length>0).map(key=>({key,data:groups[key]}));
  return <Modal visible transparent animationType="fade" onRequestClose={close}>
    <View accessibilityViewIsModal style={styles.backdrop}>
      <View testID="chat-task-board" style={[styles.sheet,{backgroundColor:C.white}]}>
        <CloseRow title={labels.title} close={close}/>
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
      </View>
    </View>
  </Modal>;
}

const styles=StyleSheet.create({
  backdrop:{flex:1,justifyContent:'center',padding:14,backgroundColor:'#0008'},
  sheet:{alignSelf:'center',width:'100%',maxWidth:620,height:'78%',borderRadius:22,padding:16},
  section:{fontSize:15,fontWeight:'700',paddingVertical:9},
  card:{gap:5,borderWidth:StyleSheet.hairlineWidth,borderRadius:14,padding:12,marginBottom:8},
  cardHeading:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:6},
  jump:{minHeight:44,flexDirection:'row',alignItems:'center',gap:5},
});
