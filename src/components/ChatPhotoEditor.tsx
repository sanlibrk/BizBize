import { photoSession, type PhotoMode } from '../lib/photoSession';
import { PHOTO_CAPTION_LIMIT, photoCaptionEnabled, trimPhotoCaption } from '../lib/photoCaption';
import { viewOncePresentation, choosePhotoSender, VIEW_ONCE_SECONDS, type ViewOnceSeconds } from '../lib/viewOncePresentation';
import { useColors } from './AppearanceProvider';
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { encode } from 'base64-arraybuffer';
import { useTranslation } from '../i18n/provider';
import { editPrivatePhoto, initialPhotoEdit, photoStickerSources, type PhotoEdit } from '../lib/photoEditor';
import { chatStickers, stickerLabel } from '../lib/chatStickers';
import type { PrivatePhoto } from '../lib/privatePhoto';
import { extendInk, inkColors, MAX_INK_STROKES, normalizedInkPoint, type InkColor, type InkStroke } from '../lib/photoInk';
import { MAX_PHOTO_STICKERS, normalizeSticker, type PhotoSticker, type PhotoStickerArt } from '../lib/photoStickers';
import { Check, Crop, PenLine, Send, Sticker, Trash2, Type, Undo2, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { photoCanvasSize } from '../lib/photoEditorLayout';

export function ChatPhotoEditor({photo,disabled,onConfirm,onCancel,onConfirmOnce,showViewOnce=false,mode='chat',operationRef}:{
  photo:PrivatePhoto; disabled:boolean; mode?:PhotoMode; onConfirm:(p:PrivatePhoto, description?:string)=>Promise<void>; onConfirmOnce?:(p:PrivatePhoto, seconds:ViewOnceSeconds)=>Promise<void>; showViewOnce?:boolean; operationRef?:{current:boolean}; onCancel:()=>void;
}) {
  const C = useColors();

  const {language,t}=useTranslation();
  const local=(tr:string,en:string,de:string)=>language==='tr'?tr:language==='de'?de:en;
  const stickerModeInput=mode==='sticker';
  const {square:squareOutput,chatControls,edge}=photoSession(mode);
  const oncePresentation=viewOncePresentation(chatControls&&showViewOnce,!!onConfirmOnce);
  const [edit,setEdit]=useState<PhotoEdit>(()=>squareOutput?{...initialPhotoEdit,ratio:1,edge}:initialPhotoEdit);
  const [preview,setPreview]=useState(photo);
  const localLock=useRef(false);
  const actionLock=operationRef??localLock;
  const [aux,setAux]=useState<'crop'|'text'>();
  const [busy,setBusy]=useState(false);
  const locked=busy||disabled;
  const [stickers,setStickers]=useState<readonly PhotoSticker[]>([]);
  const [selected,setSelected]=useState<number>();
  const [stickerMode,setStickerMode]=useState(false);
  const nextStickerId=useRef(1);
  const addSticker=(art:PhotoStickerArt)=>{
    if(locked||stickers.length>=MAX_PHOTO_STICKERS)return;
    const id=nextStickerId.current++;
    setStickers(prev=>[...prev,{id,art,x:.5,y:.5,scale:.26}]);
    setSelected(id);
  };
  const modifySticker=(id:number, change:Partial<PhotoSticker>)=>
    setStickers(prev=>prev.map(s=>s.id===id?normalizeSticker({...s,...change}):s));
  const [draw,setDraw]=useState(false);
  const [inkColor,setInkColor]=useState<InkColor>(inkColors[0]);
  const [strokes,setStrokes]=useState<readonly InkStroke[]>([]);
  const [current,setCurrent]=useState<InkStroke>();
  const active=useRef<InkStroke | undefined>(undefined);
  const [frame,setFrame]=useState({width:0,height:0});
  const {width,height}=photoCanvasSize(frame,preview);
  const previewUri=useMemo(()=>'data:image/jpeg;base64,'+encode(Uint8Array.from(preview.bytes).buffer),[preview]);
  const pen=Math.max(1,Math.min(width,height)*.009);
  const canInk=()=>draw&&!locked&&strokes.length<MAX_INK_STROKES;
  const inkStart=(event:GestureResponderEvent)=>{
    const point=normalizedInkPoint(event.nativeEvent.locationX,event.nativeEvent.locationY,width,height);
    if(point){active.current={color:inkColor,points:[point]};setCurrent(active.current);}
  };
  const inkMove=(event:GestureResponderEvent)=>{
    const point=normalizedInkPoint(event.nativeEvent.locationX,event.nativeEvent.locationY,width,height);
    if(point&&active.current){active.current=extendInk(active.current,point);setCurrent(active.current);}
  };
  const inkEnd=()=>{
    const stroke=active.current;
    if(stroke)setStrokes(prev=>[...prev,stroke].slice(0,MAX_INK_STROKES));
    active.current=undefined;setCurrent(undefined);
  };
  const inkCancel=()=>{active.current=undefined;setCurrent(undefined);};
  const setTool=(tool:'crop'|'text'|'draw'|'sticker')=>{
    Keyboard.dismiss();
    setDraw(tool==='draw' && !draw);
    setStickerMode(tool==='sticker' && !stickerMode);
    setAux(tool==='text' || tool==='crop' ? (aux===tool ? undefined : tool) : undefined);
  };
  const applyCrop=async(ratio:PhotoEdit['ratio'],zoom:1|1.25|1.6=1)=>{
    if(locked||actionLock.current)return;
    if(ratio===edit.ratio&&zoom===(edit.zoom??1)){setAux(undefined);return;}
    actionLock.current=true; setBusy(true);
    try {
      const next={...edit,ratio,zoom};
      const cropped=await editPrivatePhoto(photo,{...next,caption:''});
      setPreview(cropped);setEdit(next);setAux(undefined);
      setStrokes([]);setStickers([]);setSelected(undefined);
    } catch {Alert.alert(local('Fotoğraf kırpılamadı.','Could not crop photo.','Foto konnte nicht zugeschnitten werden.'));}
    finally{actionLock.current=false;setBusy(false);}
  };
  const crop=(ratio:PhotoEdit['ratio'],zoom:1|1.25|1.6=1)=>{
    if((ratio!==edit.ratio||zoom!==(edit.zoom??1))&&(strokes.length||stickers.length)){
      Alert.alert(local('Çizimler ve çıkartmalar kaldırılsın mı?','Remove drawings and stickers?','Zeichnungen und Sticker entfernen?'),undefined,[
        {text:t('Vazgeç'),style:'cancel'},{text:local('Kırp','Crop','Zuschneiden'),onPress:()=>void applyCrop(ratio,zoom)}]);
    } else void applyCrop(ratio,zoom);
  };
  const [cropRequest,setCropRequest]=useState<{ratio:PhotoEdit['ratio'];zoom?:1|1.25|1.6}>();
  const runCrop=useEffectEvent(crop);
  useEffect(()=>{
    if(!cropRequest)return;
    const request=setTimeout(()=>runCrop(cropRequest.ratio,cropRequest.zoom),0);
    return ()=>clearTimeout(request);
  },[cropRequest]);
  const [once,setOnce]=useState(false);
  const [seconds,setSeconds]=useState<ViewOnceSeconds>(60);
  const durationLabel = (value: ViewOnceSeconds) => t(({15:'15 sn',30:'30 sn',60:'1 dk',90:'1 dk 30 sn',120:'2 dk'} as const)[value]);
  const [description,setDescription]=useState('');
  const send=async()=>{
    if(locked||actionLock.current||(once&&oncePresentation!=='available'))return;
    Keyboard.dismiss();actionLock.current=true;setBusy(true);
    try{
      const output=edit.caption.trim()||strokes.length||stickers.length
        ? await editPrivatePhoto(photo,edit,strokes,stickers) : preview;
      await choosePhotoSender(once,(p:PrivatePhoto)=>onConfirm(p,trimPhotoCaption(description)),
        onConfirmOnce ? p=>onConfirmOnce(p,seconds) : undefined)(output);
    }catch{Alert.alert(stickerModeInput ? local('Çıkartma kaydedilemedi.','Could not save sticker.','Sticker konnte nicht gespeichert werden.') :
      local('Fotoğraf gönderilemedi.','Could not send photo.','Foto konnte nicht gesendet werden.'));}
    finally{actionLock.current=false;setBusy(false);}
  };
  const spark='#D78EAD';
  const icon=(label:string, art:React.ReactNode, action:()=>void, selected=false, id?:string)=>
    <Pressable testID={id} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{selected,disabled:locked}} disabled={locked} onPress={action}
      style={{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:selected?'#533542':'#232023'}}>
      {art}
    </Pressable>;
  const chip=(title:string, selected:boolean, action:()=>void)=>
    <Pressable key={title} accessibilityRole="button" accessibilityState={{selected,disabled:locked}} disabled={locked}
      onPress={action} style={{minHeight:44,paddingHorizontal:11,justifyContent:'center',borderRadius:12,backgroundColor:selected?'#533542':'#232023'}}>
      <Text style={{color:'white'}}>{title}</Text>
    </Pressable>;
  const sendLabel=stickerModeInput?local('Çıkartmayı kaydet','Save sticker','Sticker speichern'):mode==='chat'?t('Fotoğrafı gönder'):mode==='profile'?t('Kaydet'):t('Fotoğrafı ekle');
  const selectedItem=stickers.find(s=>s.id===selected);
  return <SafeAreaView accessibilityViewIsModal testID={stickerModeInput?'personal-sticker-editor':'chat-photo-editor'}
    style={{flex:1,backgroundColor:'#111012'}}>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingHorizontal:12,minHeight:52}}>
        {icon(t('Vazgeç'),<X color="white" size={22}/>,onCancel,false,'photo-editor-close')}
        <View style={{flexDirection:'row',gap:4}}>
          {icon(local('Kırp','Crop','Zuschneiden'),<Crop color="white" size={21}/>,()=>setTool('crop'),aux==='crop','photo-editor-crop')}
          {icon(local('Çıkartma ekle','Add sticker','Sticker hinzufügen'),<Sticker color="white" size={21}/>,()=>setTool('sticker'),stickerMode,'photo-editor-stickers')}
          {icon(local('Yazı ekle','Add text','Text hinzufügen'),<Type color="white" size={21}/>,()=>setTool('text'),aux==='text','photo-editor-text')}
          {icon(local('Çiz','Draw','Zeichnen'),<PenLine color="white" size={21}/>,()=>setTool('draw'),draw,'photo-editor-draw')}
        </View>
      </View>
      <View onLayout={event=>{const {width,height}=event.nativeEvent.layout;setFrame({width,height});}}
        style={{flex:1,width:'100%',alignItems:'center',justifyContent:'center'}}>
        <View onStartShouldSetResponder={canInk} onMoveShouldSetResponder={canInk} onResponderGrant={inkStart}
          onResponderMove={inkMove} onResponderRelease={inkEnd} onResponderTerminate={inkCancel}
          onResponderTerminationRequest={()=>false} style={{width,height,overflow:'hidden'}} testID="chat-photo-drawing-surface">
          <Image pointerEvents="none" source={{uri:previewUri}}
            resizeMode="stretch" style={{width,height}} accessibilityLabel={local('Fotoğraf önizleme','Photo preview','Fotovorschau')}/>
          {!!edit.caption.trim() && <View pointerEvents="none" style={{position:'absolute',left:'6%',right:'6%',maxHeight:'40%',
            ...(edit.placement==='top' ? {top:'6%'} : edit.placement==='center' ? {top:'38%'} : {bottom:'6%'})}}>
            <Text numberOfLines={3} style={{color:'white',fontWeight:'700',textAlign:'center',fontSize:Math.max(8,Math.min(width,height)*.065),
              textShadowColor:'#000',textShadowRadius:3,textShadowOffset:{width:0,height:1}}}>{edit.caption.trim()}</Text>
          </View>}
          <Svg pointerEvents="none" width={width} height={height} style={{position:'absolute',top:0,left:0}}>
            {[...strokes,...(current?[current]:[])].map((stroke,i)=>stroke.points.length===1
              ? <Circle key={i} cx={stroke.points[0].x*width} cy={stroke.points[0].y*height} r={pen/2} fill={stroke.color}/>
              : <Polyline key={i} points={stroke.points.map(p=>p.x*width+','+p.y*height).join(' ')} fill="none" stroke={stroke.color}
                  strokeWidth={pen} strokeLinecap="round" strokeLinejoin="round"/>)}
          </Svg>
          {stickers.map(item=><MovableSticker key={item.id} item={item} width={width} height={height}
            editing={stickerMode && !draw && !locked} selected={selected===item.id && stickerMode}
            onSelect={()=>setSelected(item.id)} onPosition={(x,y)=>modifySticker(item.id,{x,y})}/>)}

        </View>
      </View>

      {aux==='crop'&&<View style={{flexDirection:'row',justifyContent:'center',gap:4,padding:6}}>
        {squareOutput ? ([1,1.25,1.6] as const).map(zoom=>chip(zoom===1?'1:1':zoom+'×',(edit.zoom??1)===zoom,()=>setCropRequest({ratio:1,zoom}))) :

        ([[0,local('Orijinal','Original','Original')],[1,'1:1'],[.75,'3:4'],[1.3333333333333333,'4:3']] as const).map(([ratio,title])=>
          <Pressable key={ratio} accessibilityRole="button" accessibilityState={{selected:edit.ratio===ratio,disabled:locked}}
            disabled={locked} onPress={()=>setCropRequest({ratio})} style={{minHeight:44,paddingHorizontal:11,justifyContent:'center',
              borderRadius:12,backgroundColor:edit.ratio===ratio?'#533542':'#232023'}}>
            <Text style={{color:'white'}}>{title}</Text>
          </Pressable>)}
      </View>}
      {aux==='text'&&<View style={{gap:4,paddingHorizontal:12,paddingVertical:4}}>
        <TextInput autoFocus editable={!locked} maxLength={120} value={edit.caption}
          onChangeText={caption=>setEdit(previous=>({...previous,caption}))}
          placeholder={local('Fotoğrafa yazı ekle','Add text to photo','Text aufs Foto schreiben')} placeholderTextColor="#C9BFC6"
          accessibilityLabel={local('Fotoğrafa yazı ekle','Add text to photo','Text aufs Foto schreiben')}
          returnKeyType="done" onSubmitEditing={()=>setAux(undefined)}
          style={{color:'white',backgroundColor:'#232023',borderRadius:18,minHeight:44,paddingHorizontal:14}}/>
        {!!edit.caption.trim() && <View style={{flexDirection:'row',justifyContent:'center',gap:5}}>
          {([['top',local('Üst','Top','Oben')],['center',local('Orta','Middle','Mitte')],['bottom',local('Alt','Bottom','Unten')]] as const)
            .map(([placement,label])=>chip(label,edit.placement===placement,()=>setEdit(previous=>({...previous,placement}))))}
        </View>}
      </View>}
      {draw&&<View style={{flexDirection:'row',justifyContent:'center',flexWrap:'wrap'}}>
        {inkColors.map((value,i)=><Pressable key={value} accessibilityRole="button" accessibilityState={{selected:inkColor===value}}
          accessibilityLabel={local(['Siyah','Beyaz','Pembe','Mavi','Yeşil','Sarı'][i],['Black','White','Pink','Blue','Green','Yellow'][i],['Schwarz','Weiß','Rosa','Blau','Grün','Gelb'][i])}
          onPress={()=>setInkColor(value)} disabled={locked} style={{width:40,height:44,alignItems:'center',justifyContent:'center'}}>
          <View style={{width:23,height:23,borderRadius:12,backgroundColor:value,borderWidth:inkColor===value?3:1,borderColor:'white'}} />
        </Pressable>)}
        {strokes.length>0&&icon(local('Geri al','Undo','Rückgängig'),<Undo2 color="white" size={19}/>,()=>setStrokes(p=>p.slice(0,-1)))}
      </View>}
      {stickerMode&&<View style={{gap:3,paddingHorizontal:12,paddingVertical:4}}>
        {stickers.length<MAX_PHOTO_STICKERS&&<FlatList horizontal keyboardShouldPersistTaps="always" style={{height:52,flexGrow:0}}
          contentContainerStyle={{gap:6}} data={chatStickers} initialNumToRender={12} maxToRenderPerBatch={18} windowSize={5}
          keyExtractor={sticker=>sticker.id} renderItem={({item:sticker})=><Pressable accessibilityRole="button"
            accessibilityLabel={stickerLabel(sticker,language)} disabled={locked} onPress={()=>addSticker(sticker.id as PhotoStickerArt)}
            testID={'photo-sticker-'+sticker.id} style={{width:50,height:50,alignItems:'center',justifyContent:'center'}}>
            <Image source={photoStickerSources[sticker.id]} accessibilityElementsHidden style={{width:45,height:45}} resizeMode="contain"/>
          </Pressable>}/>}
        {selectedItem&&<View style={{flexDirection:'row',justifyContent:'center',gap:5}}>
          {chip(local('Küçült','Smaller','Kleiner'),false,()=>modifySticker(selectedItem.id,{scale:selectedItem.scale-.05}))}
          {chip(local('Büyüt','Larger','Größer'),false,()=>modifySticker(selectedItem.id,{scale:selectedItem.scale+.05}))}
          {icon(local('Kaldır','Remove','Entfernen'),<Trash2 color="white" size={19}/>,()=>{
            setStickers(prev=>prev.filter(s=>s.id!==selectedItem.id));setSelected(undefined);
          })}
        </View>}
      </View>}
      {chatControls && (photoCaptionEnabled || oncePresentation === 'available') &&
        <View style={{marginHorizontal:12,flexDirection:'row',alignItems:'center',borderWidth:1,
          borderColor:'#545054',borderRadius:26,minHeight:46,paddingHorizontal:4,backgroundColor:'#181719'}}>
          {photoCaptionEnabled && <TextInput value={description} onChangeText={setDescription}
            editable={!locked && !once} maxLength={PHOTO_CAPTION_LIMIT} placeholder={t('Açıklama ekle…')}
            accessibilityLabel={t('Açıklama ekle…')} placeholderTextColor="#C2B9BF" returnKeyType="done"
            testID="photo-editor-description" style={{flex:1,minHeight:44,paddingHorizontal:12,color:'white'}}/>}
          {oncePresentation==='available' && !trimPhotoCaption(description) && icon(t('Bir kez görüntüle'),
            <Text style={{borderWidth:1,borderStyle:'dashed',borderColor:once?spark:'#F9F1F5',color:once?spark:'white',
              width:22,height:22,borderRadius:11,textAlign:'center',overflow:'hidden'}}>1</Text>,
             ()=>{Keyboard.dismiss();setOnce(value=>!value);},once,'photo-editor-once')}
        </View>}
      {once && oncePresentation==='available' && <View testID="photo-editor-once-duration" style={{paddingHorizontal:12,paddingTop:8,gap:4}}>
        <Text style={{color:'white',fontWeight:'600'}}>{t('Açma süresi')}</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:4}}>
          {VIEW_ONCE_SECONDS.map(value=>chip(durationLabel(value),value===seconds,()=>setSeconds(value)))}
        </View>
        <Text style={{color:'#E5DBE2'}}>{t('Süre gönderilince başlar. Partnerin fotoğrafı bu süre içinde yalnızca bir kez açabilir.')}</Text>
      </View>}
      <View style={{minHeight:60,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,paddingHorizontal:12}}>
        <Text style={{color:'#E5DBE2'}}>{stickerModeInput
          ? local('Çıkartma Benimkiler’e eklenir.','Saved to My stickers.','Unter Meine Sticker gespeichert.')
          : mode==='chat'?t('Partnerin'):t('Fotoğrafı ekle')}</Text>
        <Pressable testID="photo-editor-confirm" accessibilityRole="button" accessibilityLabel={once?t('Tek görünümlük fotoğrafı gönder')+': '+durationLabel(seconds):sendLabel}
          accessibilityState={{disabled:locked,busy}} disabled={locked} onPress={()=>void send()}
          style={{height:46,minWidth:46,paddingHorizontal:!chatControls?14:0,borderRadius:23,alignItems:'center',justifyContent:'center',
            backgroundColor:locked?'#4C4148':C.pink}}>
          {!chatControls ? <Text style={{color:'white',fontWeight:'700'}}>{busy?'…': mode==='memory'?t('Fotoğrafı ekle'):t('Kaydet')}</Text> :
            once ? <Check color="white" size={21}/> : <Send color="white" size={21}/>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;

}


function MovableSticker({item,width,height,editing,selected,onSelect,onPosition}:{
  item:PhotoSticker;width:number;height:number;editing:boolean;selected:boolean;
  onSelect:()=>void; onPosition:(x:number,y:number)=>void;
}) {
  const origin=useRef<{x:number;y:number;pageX:number;pageY:number}|undefined>(undefined);
  const dragStart=(event:GestureResponderEvent)=>{
    const {pageX,pageY}=event.nativeEvent;
    origin.current={x:item.x,y:item.y,pageX,pageY};onSelect();
  };
  const dragMove=(event:GestureResponderEvent)=>{
    const start=origin.current;
    if(!start||width<=0||height<=0)return;
    const {pageX,pageY}=event.nativeEvent;
    onPosition(start.x+(pageX-start.pageX)/width,start.y+(pageY-start.pageY)/height);
  };
  const dragEnd=()=>{origin.current=undefined;};
  const edge=Math.min(width,height)*item.scale;
  return <View onStartShouldSetResponder={()=>editing} onResponderGrant={dragStart} onResponderMove={dragMove}
    onResponderTerminationRequest={()=>false} onResponderRelease={dragEnd} onResponderTerminate={dragEnd} pointerEvents={editing?'auto':'none'} style={{position:'absolute',
    left:item.x*width-edge/2,top:item.y*height-edge/2,width:edge,height:edge}}>
    <Image pointerEvents="none" source={photoStickerSources[item.art]} resizeMode="contain" style={{width:edge,height:edge}}/>
    {selected&&<View pointerEvents="none" style={{position:'absolute',left:0,right:0,top:0,bottom:0,borderWidth:1,borderColor:'white',borderStyle:'dashed'}}/>}
  </View>;
}
