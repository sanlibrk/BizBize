import { useColors } from './AppearanceProvider';
import { useRef, useState } from 'react';
import { Alert, FlatList, Image, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { encode } from 'base64-arraybuffer';
import { useTranslation } from '../i18n/provider';
import { editPrivatePhoto, initialPhotoEdit, photoStickerSources, type PhotoEdit } from '../lib/photoEditor';
import { chatStickers, stickerLabel } from '../lib/chatStickers';
import type { PrivatePhoto } from '../lib/privatePhoto';
import { extendInk, inkColors, MAX_INK_STROKES, normalizedInkPoint, type InkColor, type InkStroke } from '../lib/photoInk';
import { MAX_PHOTO_STICKERS, normalizeSticker, type PhotoSticker, type PhotoStickerArt } from '../lib/photoStickers';
import { Button } from './ui';

export function ChatPhotoEditor({photo,disabled,onConfirm,onCancel,onConfirmOnce,mode='chat'}:{
  photo:PrivatePhoto; disabled:boolean; mode?:'chat'|'sticker'; onConfirm:(p:PrivatePhoto)=>Promise<void>; onConfirmOnce?:(p:PrivatePhoto)=>Promise<void>; onCancel:()=>void;
}) {
  const C = useColors();

  const {language,t}=useTranslation();
  const local=(tr:string,en:string,de:string)=>language==='tr'?tr:language==='de'?de:en;
  const stickerModeInput=mode==='sticker';
  const [edit,setEdit]=useState<PhotoEdit>(()=>stickerModeInput?{...initialPhotoEdit,ratio:1,edge:448}:initialPhotoEdit);
  const [preview,setPreview]=useState(photo);
  const [applied,setApplied]=useState(edit);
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
  const aspect=preview.width/preview.height;
  const width=Math.min(frame.width,245*aspect);
  const height=width/aspect;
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
  const dirty=JSON.stringify(edit)!==JSON.stringify(applied);
  const update=async()=>{
    if(locked||!dirty)return;
    setBusy(true);
    try {setPreview(await editPrivatePhoto(photo,edit));if(edit.ratio!==applied.ratio){setStrokes([]);setStickers([]);setSelected(undefined);}setApplied(edit);}
    catch {Alert.alert(local('Fotoğraf düzenlenemedi.','Could not edit photo.','Foto konnte nicht bearbeitet werden.'));}
    finally{setBusy(false);}
  };
  const send=async(once=false)=>{
    if(locked||dirty||(once&&!onConfirmOnce))return;
    setBusy(true);
    try {await (once?onConfirmOnce!:onConfirm)(strokes.length || stickers.length ? await editPrivatePhoto(photo,edit,strokes,stickers) : preview);}
    catch {Alert.alert(local('Fotoğraf gönderilemedi.','Could not send photo.','Foto konnte nicht gesendet werden.'));}
    finally {setBusy(false);}
  };
  const chip=(title:string, selected:boolean, choose:()=>void)=><Pressable key={title} onPress={choose} disabled={locked}
    accessibilityRole="button" accessibilityState={{selected,disabled:locked}}
    style={{minHeight:44,justifyContent:'center',backgroundColor:selected?C.pink:C.pale,borderRadius:9,paddingHorizontal:10}}>
    <Text style={{color:selected?C.white:C.ink}}>{title}</Text>
  </Pressable>;
  return <KeyboardAvoidingView behavior="padding" style={{height:'100%',width:'100%'}}>
    <ScrollView keyboardShouldPersistTaps="handled" scrollEnabled={!draw && !stickerMode} contentContainerStyle={{flexGrow:1,justifyContent:'center',gap:8}}>
      <View onLayout={event=>setFrame(event.nativeEvent.layout)} style={{height:245,width:'100%',alignItems:'center',justifyContent:'center'}}>
        <View onStartShouldSetResponder={canInk} onMoveShouldSetResponder={canInk} onResponderGrant={inkStart}
          onResponderMove={inkMove} onResponderRelease={inkEnd} onResponderTerminate={inkCancel}
          onResponderTerminationRequest={()=>false} style={{width,height,overflow:'hidden'}} testID="chat-photo-drawing-surface">
          <Image pointerEvents="none" source={{uri:'data:image/jpeg;base64,'+encode(Uint8Array.from(preview.bytes).buffer)}}
            resizeMode="stretch" style={{width,height}} accessibilityLabel={local('Fotoğraf önizleme','Photo preview','Fotovorschau')}/>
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
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
        {chip(draw?local('Kalemi kapat','Done drawing','Zeichnen beenden'):local('Çiz','Draw','Zeichnen'),draw,()=>{setStickerMode(false);setDraw(!draw);})}
        {strokes.length>0&&chip(local('Geri al','Undo','Rückgängig'),false,()=>setStrokes(p=>p.slice(0,-1)))}
        {draw&&inkColors.map((value,i)=><Pressable key={value} accessibilityRole="button" accessibilityState={{selected:inkColor===value}}
          accessibilityLabel={local(['Siyah','Beyaz','Pembe','Mavi','Yeşil','Sarı'][i],['Black','White','Pink','Blue','Green','Yellow'][i],['Schwarz','Weiß','Rosa','Blau','Grün','Gelb'][i])}
          onPress={()=>setInkColor(value)} disabled={locked} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}>
          <View style={{width:26,height:26,borderRadius:13,backgroundColor:value,borderWidth:inkColor===value?3:1,borderColor:'white'}} />
        </Pressable>)}
      </View>
      <View style={{flexDirection:'row',gap:6,flexWrap:'wrap'}}>
        {chip(stickerMode?local('Sticker düzenlemeyi kapat','Finish stickers','Sticker fertig'):local('Sticker ekle','Add sticker','Sticker hinzufügen'),stickerMode,
          ()=>{setDraw(false);setStickerMode(!stickerMode);})}
        {stickerMode && stickers.length<MAX_PHOTO_STICKERS && <FlatList horizontal nestedScrollEnabled keyboardShouldPersistTaps="always"
          style={{width:'100%',flexGrow:0}} contentContainerStyle={{gap:6}} data={chatStickers}
          initialNumToRender={12} maxToRenderPerBatch={18} windowSize={5} keyExtractor={sticker=>sticker.id}
          renderItem={({item:sticker})=><Pressable accessibilityRole="button" accessibilityLabel={stickerLabel(sticker,language)}
            testID={'photo-sticker-'+sticker.id} disabled={locked} onPress={()=>addSticker(sticker.id as PhotoStickerArt)}
            style={{minWidth:50,minHeight:50,alignItems:'center',justifyContent:'center',borderRadius:9,backgroundColor:C.pale}}>
            <Image source={photoStickerSources[sticker.id]} accessibilityElementsHidden style={{width:45,height:45}} resizeMode="contain" />
          </Pressable>}/>}
        {stickerMode && selected!==undefined && stickers.some(s=>s.id===selected) && <>
          {chip(local('Küçült','Smaller','Kleiner'),false,()=>modifySticker(selected,{scale:(stickers.find(s=>s.id===selected)?.scale??.26)-.05}))}
          {chip(local('Büyüt','Larger','Größer'),false,()=>modifySticker(selected,{scale:(stickers.find(s=>s.id===selected)?.scale??.26)+.05}))}
          {chip(local('Kaldır','Remove','Entfernen'),false,()=>{setStickers(prev=>prev.filter(s=>s.id!==selected));setSelected(undefined);})}
        </>}
        {stickerMode && stickers.length>0 && chip(local('Son ekleneni geri al','Undo last addition','Letzten entfernen'),false,()=>{
          setSelected(undefined);setStickers(prev=>prev.slice(0,-1));
        })}
      </View>
      <Text style={{color:'white'}}>{preview.width} × {preview.height} px</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
        {(stickerModeInput?[[1,'1:1']] as const:[[0,local('Orijinal','Original','Original')],[1,'1:1'],[.75,'3:4'],[4/3,'4:3']] as const).map(([value,title])=>
          chip(title,edit.ratio===value,()=>setEdit({...edit,ratio:value as PhotoEdit['ratio']})))}
      </View>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
        {(stickerModeInput?[224,320,448] as const:[480,720,1024] as const).map(value=>chip(value+' px',edit.edge===value,()=>setEdit({...edit,edge:value})))}
      </View>
      <TextInput value={edit.caption} onChangeText={caption=>setEdit({...edit,caption})} maxLength={120} editable={!locked}
        accessibilityLabel={local('Fotoğrafa yazı ekle','Add text to photo','Text aufs Foto schreiben')}
        placeholder={local('Fotoğrafa yazı ekle','Add text to photo','Text aufs Foto schreiben')}
        style={{backgroundColor:C.white,color:C.ink,padding:12,borderRadius:9}} />
      {Boolean(edit.caption.trim())&&<View style={{flexDirection:'row',gap:6,flexWrap:'wrap'}}>
        {([{at:'top',txt:local('Üst','Top','Oben')},{at:'center',txt:local('Orta','Middle','Mitte')},{at:'bottom',txt:local('Alt','Bottom','Unten')}] as const)
          .map(p=>chip(p.txt,edit.placement===p.at,()=>setEdit({...edit,placement:p.at})))}
      </View>}
      <Button title={local('Önizlemeyi güncelle','Update preview','Vorschau aktualisieren')} disabled={locked||!dirty} busy={busy} onPress={()=>void update()}/>
      <Button title={stickerModeInput?local('Kategori seç','Choose category','Kategorie wählen'):local('Fotoğrafı gönder','Send photo','Foto senden')} disabled={locked||dirty} onPress={()=>void send()}/>
      {!stickerModeInput && onConfirmOnce && <Button title={t('Bir kez görüntüle')} disabled={locked||dirty}
        onPress={()=>Alert.alert(t('Tek seferlik fotoğraf'),
          t('Yalnızca bir kez açılır. Ekran görüntüsü engellenmez.'),
          [{text:local('Vazgeç','Cancel','Abbrechen'),style:'cancel'},{text:local('Gönder','Send','Senden'),onPress:()=>void send(true)}])}/>}
      <Button title={local('Vazgeç','Cancel','Abbrechen')} secondary disabled={locked} onPress={onCancel}/>
    </ScrollView>
  </KeyboardAvoidingView>;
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
