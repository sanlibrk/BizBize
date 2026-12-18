import { useColors } from './AppearanceProvider';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Button } from './ui';
import { pickPhoto, uriFor } from './PrivatePhoto';
import { cleanPrivateJpeg, type PrivatePhoto } from '../lib/privatePhoto';
import { checkedCustomStickerCategory, decodePersonalStickerCatalog, encodePersonalStickerMetadata, MAX_PERSONAL_CATEGORIES, MAX_PERSONAL_STICKERS,
  personalStickerCategories, personalStickerCategoryFor, personalStickerFileName, personalStickerMetadataKey,
  personalStickerPhoto, personalStickerSelection, type PersonalStickerCategory, type PersonalStickerFilter,
  type CustomStickerCategory, type PersonalStickerMetadata } from '../lib/personalSticker';
import { ChatPhotoEditor } from './ChatPhotoEditor';
import { photoEditorAvailable } from '../lib/photoEditor';
import { useTranslation } from '../i18n/provider';
import { normalizeStickerSearch, stickerSearchWords } from '../lib/chatStickers';

function boxFor(scope:string) { return new Directory(Paths.cache, 'personal-stickers-v1', scope); }

function makePersonalStickerName() { return Date.now() + '-' + randomUUID(); }

export function PersonalStickers({ scope, busy, onSend, recentOnly = false, query = '', createRequest = 0 }: {
  scope: string; busy:boolean; recentOnly?:boolean; query?:string; createRequest?:number; onSend: (image:PrivatePhoto) => Promise<void>;
}) {
  const C = useColors();

  const { language } = useTranslation();
  const { height } = useWindowDimensions();
  const tr = (turkish:string, english:string, german:string) =>
    language === 'de' ? german : language === 'en' ? english : turkish;
  const [files,setFiles] = useState<File[]>([]);
  const [editorDraft,setEditorDraft] = useState<PrivatePhoto>();
  const [draft,setDraft] = useState<PrivatePhoto>();
  const [working,setWorking] = useState(false);
  const [ready,setReady] = useState(false);
  const [filter,setFilter] = useState<PersonalStickerFilter>('all');
  const [selected,setSelected] = useState<PersonalStickerCategory>('uncategorized');
  const [editing,setEditing] = useState<File>();
  const [categories,setCategories] = useState<CustomStickerCategory[]>([]);
  const [newCategory,setNewCategory] = useState<string>();
  const [categoryError,setCategoryError] = useState(false);
  const storedCategories = useRef<CustomStickerCategory[]>([]);
  const [metadata,setMetadata] = useState<PersonalStickerMetadata>({});
  const storedMeta = useRef<PersonalStickerMetadata>({});
  const metaKey = personalStickerMetadataKey(scope);
  const active = useRef(true), lock = useRef(false), editorOperation = useRef(false);
  const dir = boxFor(scope);
  function refresh() {
    try {
      setFiles(dir.exists ? dir.list().filter((f): f is File => f instanceof File && personalStickerFileName.test(f.name))
        .sort((a,b) => b.name.localeCompare(a.name)).slice(0,MAX_PERSONAL_STICKERS) : []);
    } catch { setFiles([]); }
  }
  useEffect(() => {
    active.current = true;
    let here = true;
    const load = async () => {
      let info:ReturnType<typeof decodePersonalStickerCatalog>;
      try { info = decodePersonalStickerCatalog(await AsyncStorage.getItem(metaKey)); }
      catch { info = {stickers:{},categories:[]}; }
      if (!here || !active.current) return;
      storedMeta.current = info.stickers; setMetadata(info.stickers);
      storedCategories.current = info.categories; setCategories(info.categories);
      refresh(); setReady(true);
    };
    void load();
    return () => { here = false; active.current = false; };
    // Component identity is keyed to the signed-in account and current pair.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metaKey]);
  async function run(action: () => Promise<void> | void) {
    if (busy || lock.current || !ready) return;
    lock.current = true; setWorking(true);
    try { await action(); }
    catch {
      if (active.current) Alert.alert(tr('Sticker işlemi tamamlanamadı.', 'Could not complete the sticker action.', 'Sticker-Aktion fehlgeschlagen.'));
    } finally {
      lock.current = false;
      if (active.current) setWorking(false);
    }
  }
  async function writeMetadata(next:PersonalStickerMetadata, names:readonly string[], nextCategories:readonly CustomStickerCategory[]=storedCategories.current) {
    const serialized = encodePersonalStickerMetadata(next,names,nextCategories);
    await AsyncStorage.setItem(metaKey,serialized);
    if (!active.current) return;
    const committed = decodePersonalStickerCatalog(serialized);
    storedMeta.current = committed.stickers; setMetadata(committed.stickers);
    storedCategories.current = committed.categories; setCategories(committed.categories);
  }
  const close = () => { setEditorDraft(undefined); setDraft(undefined); setEditing(undefined); setNewCategory(undefined); setCategoryError(false); };
  const addCustomCategory = () => run(async()=> {
    if (newCategory === undefined) return;
    const next = checkedCustomStickerCategory('custom-'+randomUUID(),newCategory,storedCategories.current);
    if (!next) { setCategoryError(true); return; }
    await writeMetadata(storedMeta.current,files.map(f=>f.name),[...storedCategories.current,next]);
    if (active.current) { setSelected(next.id); setNewCategory(undefined); setCategoryError(false); }
  });
  const add = () => run(async () => {
    if (files.length >= MAX_PERSONAL_STICKERS) {
      Alert.alert(tr('Önce bir çıkartma kaldır.', 'Remove one sticker first.', 'Entferne zuerst einen Sticker.'));
      return;
    }
    const picked = await pickPhoto('gallery', true);
    if (!active.current || !picked || picked === 'denied') return;
    if (!personalStickerPhoto(picked)) throw new Error('Invalid sticker');
    close(); setSelected('uncategorized');
    if (photoEditorAvailable) setEditorDraft(picked); else setDraft(picked);
  });
  const handledCreateRequest=useRef(0);
  const openFromShortcut=useEffectEvent(()=>{void add();});
  useEffect(()=>{
    if (!createRequest) { handledCreateRequest.current=0; return; }
    if (recentOnly || !ready || busy || working || handledCreateRequest.current===createRequest) return;
    handledCreateRequest.current=createRequest;
    queueMicrotask(()=>{if(active.current) openFromShortcut();});
  },[createRequest,recentOnly,ready,busy,working]);
  const saveSticker = async (image:PrivatePhoto, category:PersonalStickerCategory) => {
    if (!active.current) return;
    if (!personalStickerPhoto(image) || files.length >= MAX_PERSONAL_STICKERS) throw new Error('Invalid sticker');
    dir.create({intermediates:true,idempotent:true});
    const name = makePersonalStickerName();
    const temp = new File(dir, name + '.tmp');
    try {
      temp.create();
      await temp.write(image.bytes);
      if (!active.current) return;
      const dest = new File(dir, name + '.jpg');
      await temp.move(dest);
      if (!active.current) return;
      try {
        if (category !== 'uncategorized') {
          await writeMetadata({...storedMeta.current,[dest.name]:{category}},[...files.map(f=>f.name),dest.name]);
        }
      } catch (error) {
        if (dest.exists) dest.delete();
        throw error;
      }
      if (!active.current) return;
      setFilter(category === 'uncategorized' ? 'all' : category);
      close(); refresh();
    } finally {
      try { if (temp.name.endsWith('.tmp') && temp.exists) temp.delete(); } catch { /* best effort */ }
    }
  };
  const save = () => run(async()=>{if(draft) await saveSticker(draft,selected);});
  const moveCategory = () => run(async () => {
    if (!editing?.exists) return;
    await writeMetadata({...storedMeta.current,[editing.name]:{...storedMeta.current[editing.name],category:selected}},files.map(f=>f.name));
    if (active.current) { setFilter(selected); close(); }
  });
  const removeEdited = () => {
    const file = editing;
    if (!file) return;
    Alert.alert(tr('Sticker cihazdan kaldırılsın mı?', 'Remove sticker from this device?', 'Sticker von diesem Gerät entfernen?'), undefined, [
      {text:tr('Vazgeç','Cancel','Abbrechen'),style:'cancel'},
      {text:tr('Kaldır','Remove','Entfernen'),style:'destructive',onPress:()=>{ if (active.current) void run(async ()=>{
        if (file.exists) file.delete();
        close(); refresh();
        await writeMetadata(storedMeta.current,files.filter(f=>f.name!==file.name).map(f=>f.name)).catch(()=>{});
      }); }},
    ]);
  };
  const locale = language === 'de' ? 3 : language === 'en' ? 2 : 1;

  const preview = draft && uriFor(draft);
  const availableCategories = [...categories.map(({id,name})=>[id,name] as const),
    ...personalStickerCategories.map(category=>[category[0],category[locale]] as const)];
  const choices = [
    ['all',tr('Tümü','All','Alle')],
    ...availableCategories,
  ] as readonly (readonly [PersonalStickerFilter,string])[];
  const words = stickerSearchWords(query);
  const visible = personalStickerSelection(files,metadata,recentOnly?'recent':filter).filter(file=>{
    if (!words.length) return true;
    const id=personalStickerCategoryFor(file.name,metadata);
    const label=availableCategories.find(([category])=>category===id)?.[1]??'';
    return words.every(word=>normalizeStickerSearch(label).includes(word));
  });
  const selectedLabel = availableCategories.find(([id])=>id===selected)?.[1];
  const locked = busy || working || !ready;
  const categoryControls = <ScrollView horizontal keyboardShouldPersistTaps="always" style={{flexGrow:0}}>
    {availableCategories.map(([id,name])=><Pressable key={id} testID={'personal-sticker-category-'+id}
      accessibilityRole="button" accessibilityState={{selected:selected===id,disabled:locked}} disabled={locked}
      onPress={()=>setSelected(id)} style={{minHeight:44,paddingHorizontal:9,justifyContent:'center',
        backgroundColor:selected===id?C.pale:'transparent',borderRadius:8}}>
      <Text style={{color:selected===id?C.ink:'white'}}>{name}</Text>
    </Pressable>)}
  </ScrollView>;
  return <View testID="personal-sticker-picker" style={{flex:1,minHeight:0}}>
    {recentOnly && <Text accessibilityRole="header" style={{color:C.ink,fontWeight:'700',paddingVertical:3}}>{tr('Benimkiler','My stickers','Meine Sticker')}</Text>}
    {!recentOnly && <Pressable testID="personal-sticker-create" accessibilityRole="button" disabled={locked}
      onPress={() => void add()} style={{minHeight:44,justifyContent:'center'}}>
      <Text style={{color:C.pink,fontWeight:'700'}}>{tr('＋ Çıkartma oluştur', '＋ Create sticker', '＋ Sticker erstellen')}</Text>
    </Pressable>}
    {!recentOnly && (files.length>0 || categories.length>0) && <ScrollView horizontal keyboardShouldPersistTaps="always" style={{flexGrow:0,flexShrink:0}} contentContainerStyle={{gap:4}}>
      {choices.map(([id,label])=><Pressable key={id} testID={'personal-sticker-filter-'+id}
        accessibilityRole="tab" accessibilityState={{selected:filter===id}} onPress={()=>setFilter(id)}
        style={{minHeight:44,paddingHorizontal:10,borderRadius:8,justifyContent:'center',backgroundColor:filter===id?C.pale:'transparent'}}>
        <Text style={{color:C.ink,fontWeight:filter===id?'700':'400'}}>{label}</Text>
      </Pressable>)}
    </ScrollView>}
    {ready && visible.length===0 && <Text style={{color:C.muted,paddingVertical:3}}>
      {recentOnly ? tr('Gönderdiklerin burada görünür.','Sent stickers appear here.','Gesendete Sticker stehen hier.')
        : words.length ? tr('Bu adla kategori bulunamadı.','No matching category.','Keine passende Kategorie.')
        : tr('Bu kategoride çıkartma yok.','No stickers in this category.','Keine Sticker in dieser Kategorie.')}
    </Text>}
    {!!visible.length && <ScrollView keyboardShouldPersistTaps="always" style={{flex:1,minHeight:0}}
      contentContainerStyle={{gap:8,paddingVertical:3,flexDirection:'row',flexWrap:'wrap'}}>
      {visible.map((file,i) => <Pressable key={file.name} testID="personal-sticker-send" accessibilityRole="button"
        accessibilityLabel={tr('Kişisel sticker', 'Personal sticker', 'Persönlicher Sticker') + ' ' + (i+1)}
        accessibilityHint={tr('Gönder. Düzenlemek için basılı tut.', 'Send. Hold to edit.', 'Senden. Zum Bearbeiten gedrückt halten.')}
        disabled={locked} hitSlop={2}
        onPress={() => void run(async () => {
          if (!file.size || file.size>120000) throw new Error('Invalid sticker size');
          const cleaned = cleanPrivateJpeg(await file.bytes());
          if (!active.current) return;
          if (!cleaned || !personalStickerPhoto(cleaned)) throw new Error('Invalid sticker pixels');
          await onSend(cleaned);
          if (!active.current) return;
          const next = {...storedMeta.current,[file.name]:{category:personalStickerCategoryFor(file.name,storedMeta.current),sentAt:Date.now()}};
          // History is best-effort; an already-sent sticker must never appear to fail or repeat.
          await writeMetadata(next,files.map(f=>f.name)).catch(()=>{});
        })}
        onLongPress={() => { setSelected(personalStickerCategoryFor(file.name,storedMeta.current)); setEditing(file); }}>
        <Image source={{uri:file.uri}} style={{width:54,height:54,borderRadius:8}} resizeMode="cover" />
      </Pressable>)}
    </ScrollView>}
    <Modal visible={!!editorDraft} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => { if (!locked && !editorOperation.current) close(); }}>
      {editorDraft && <ChatPhotoEditor operationRef={editorOperation} mode="sticker" photo={editorDraft} disabled={locked}
        onConfirm={edited=>saveSticker(edited,'uncategorized')} onCancel={() => { if (!editorOperation.current) close(); }}/>}
    </Modal>
    <Modal visible={Boolean(preview || editing)} animationType="fade" transparent onRequestClose={() => { if (!locked) close(); }}>
      <KeyboardAvoidingView behavior="padding" accessibilityViewIsModal style={{flex:1,backgroundColor:'#000B'}}>
        <ScrollView testID="personal-sticker-dialog-scroll" keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive" contentInsetAdjustmentBehavior="always"
          style={{flex:1}} contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center',gap:10,padding:18}}>
          {newCategory === undefined && (preview || editing) && <Image source={{uri:preview || editing?.uri}} testID="personal-sticker-preview" resizeMode="contain"
            accessibilityLabel={tr('Sticker önizlemesi','Sticker preview','Stickervorschau')}
            style={{width:'100%',height:Math.min(240,Math.round(height*.38))}} />}
          {newCategory === undefined && <>
            <Text style={{color:'white',textAlign:'center'}}>{tr('Cihazda kaydolur. Yalnızca gönderince partnerin görür.',
              'Saved on this device. Your partner only sees it when you send it.',
              'Wird auf diesem Gerät gespeichert. Dein Partner sieht ihn erst nach dem Senden.')}</Text>
            <Text style={{color:'white'}}>{tr('Kategori', 'Category', 'Kategorie')}{selectedLabel ? ': '+selectedLabel : ''}</Text>
            {categoryControls}
          </>}

          {newCategory === undefined && categories.length<MAX_PERSONAL_CATEGORIES && <Pressable
            testID="personal-sticker-new-category" accessibilityRole="button" disabled={locked}
            onPress={()=>setNewCategory('')} style={{minHeight:44,justifyContent:'center'}}>
            <Text style={{color:'white',fontWeight:'700'}}>{tr('＋ Yeni kategori','＋ New category','＋ Neue Kategorie')}</Text>
          </Pressable>}
          {newCategory !== undefined && <View style={{width:'100%',maxWidth:420,gap:6}}>
            <TextInput testID="personal-sticker-new-category-name" value={newCategory} editable={!locked}
              accessibilityLabel={tr('Kategori adı','Category name','Kategoriename')}
              placeholder={tr('Kategori adı','Category name','Kategoriename')} placeholderTextColor={C.muted}
              autoFocus maxLength={64} returnKeyType="done" onSubmitEditing={()=>void addCustomCategory()}
              onChangeText={value=>{setNewCategory(value);setCategoryError(false);}}
              style={{minHeight:44,paddingHorizontal:10,borderRadius:8,backgroundColor:'white',color:C.ink}} />
            {categoryError && <Text accessibilityRole="alert" style={{color:'white'}}>
              {tr('Bu ad kullanılamıyor. Benzersiz ve en fazla 32 karakterlik bir ad gir.',
                'Choose a unique name using no more than 32 characters.',
                'Wähle einen eindeutigen Namen mit höchstens 32 Zeichen.')}
            </Text>}
            <Button title={tr('Kategoriyi oluştur','Create category','Kategorie erstellen')} disabled={locked || !newCategory.trim()}
              onPress={()=>void addCustomCategory()} />
            <Button title={tr('Kategori oluşturmaktan vazgeç','Cancel category creation','Kategorie nicht erstellen')} secondary disabled={locked}
              onPress={()=>{setNewCategory(undefined);setCategoryError(false);}} />
          </View>}
          {newCategory === undefined && <Button title={editing ? tr('Kategoriyi kaydet','Save category','Kategorie speichern')
            : tr('Sticker’ı kaydet', 'Save sticker', 'Sticker speichern')} disabled={locked} onPress={() => void (editing ? moveCategory() : save())} />}
          {editing && newCategory === undefined && <Button title={tr('Kaldır','Remove','Entfernen')} secondary disabled={locked} onPress={removeEdited} />}
          <Button title={tr('Vazgeç', 'Cancel', 'Abbrechen')} secondary disabled={locked} onPress={close} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  </View>;
}
