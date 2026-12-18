import React, { useState } from 'react';
import { Image, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Manipulator from 'expo-image-manipulator';
import { useTranslation } from '../i18n/provider';
import { usePairProfiles, type AvatarChoice } from './PairProfileProvider';
import { sanitizeProfileJpeg } from '../lib/profilePhoto';
import { Body, Button, Heading } from './ui';
import { useApp } from '../store';
import { useColors } from './AppearanceProvider';

export function ProfileEditor() {
  const C = useColors();
  const { enabled, save, saveName, names } = usePairProfiles();
  const { userId } = useApp();
  const { t } = useTranslation();
  const [nameDraft, setNameDraft] = useState<string>();
  const [choice, setChoice] = useState<AvatarChoice>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!enabled) return null;
  const run = async (work: () => Promise<void>) => {
    setFailed(false); setBusy(true);
    try { await work(); } catch { setFailed(true); } finally { setBusy(false); }
  };
  const pick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], exif: false });
    if (result.canceled) return;
    const { uri, width, height } = result.assets[0];
    if (!width || !height) throw new Error('Invalid image');
    const length = Math.min(width, height);
    const actions: Manipulator.Action[] = [{ crop: { originX: Math.floor((width-length)/2), originY: Math.floor((height-length)/2), width: length, height: length } }, { resize: { width: 192 } }];
    const image = await Manipulator.manipulateAsync(uri, actions, { format: Manipulator.SaveFormat.JPEG, compress: .6, base64: true });
    setChoice({ kind: 'photo', jpeg: sanitizeProfileJpeg(image.base64 ?? '') });
  };
  return <View style={{ gap: 8 }}>
    <Heading size={18}>{t("Profilini düzenle")}</Heading>
    <Body>{t("Profil adı")}</Body>
    <TextInput accessibilityLabel={t("Profil adı")} testID="profile-display-name" value={nameDraft ?? names[userId] ?? ''}
      editable={!busy} onChangeText={setNameDraft} maxLength={40} autoCapitalize="words"
      style={{ color: C.ink, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 10 }} />
    {nameDraft !== undefined && <Button title={t("Adı kaydet")} busy={busy}
      onPress={() => void run(async () => { await saveName(nameDraft); setNameDraft(undefined); })} />}
    <Body muted>{t("Profil fotoğrafını yalnızca aktif eşleştiğin kişi görür.")}</Body>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
      {(['Rex', 'Teddy'] as const).map(kind => <Button key={kind} title={kind} secondary disabled={busy} onPress={() => setChoice({ kind })} />)}
      <Button title={t("Fotoğraf seç")} secondary disabled={busy} onPress={() => void run(pick)} />
      <Button title={t("Varsayılana dön")} secondary disabled={busy} onPress={() => setChoice({ kind: 'default' })} />
    </View>
    {choice?.kind === 'photo' && <Image source={{ uri: 'data:image/jpeg;base64,' + choice.jpeg }} style={{ width: 54, height: 54, borderRadius: 27 }} />}
    {choice && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
      <Button title={t("Kaydet")} busy={busy} onPress={() => void run(async () => { await save(choice); setChoice(undefined); })} />
      <Button title={t("Vazgeç")} secondary disabled={busy} onPress={() => setChoice(undefined)} />
    </View>}
    {failed && <Body style={{ color: C.pink }}>{t("Profil kaydedilemedi.")}</Body>}
  </View>;
}
