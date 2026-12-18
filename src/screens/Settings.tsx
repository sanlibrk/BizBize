import { ProfileEditor } from '../components/ProfileEditor';
import { usePairProfiles } from '../components/PairProfileProvider';
import { AppearanceSettings } from '../components/AppearanceSettings';
import { useColors } from '../components/AppearanceProvider';
import type { ThemeColors } from '../lib/themePreferences';
import { PairAvatar } from '../components/PairAvatar';
import { profileLabel } from '../lib/chatDisplayName';
import { pairAvatar } from '../lib/pairAvatars';
import { errorSource } from '../i18n/translate';
import { LanguageSelector } from '../components/LanguageSelector';
import { supportsChatPush } from '../lib/chatPushDevice';
import { hasPushToneSettings } from '../lib/notificationTones';
import { ChatPushSettings } from '../components/ChatPushSettings';
import { PairStatusSettings } from '../components/PairStatus';
import { useTranslation } from '../i18n/provider';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { AppState, BackHandler, Pressable, ScrollView, StyleSheet, View, Text, TextInput } from 'react-native';
import { ArrowLeft, Bell, ChevronRight, Globe, MapPin, Palette, ShieldCheck, KeyRound, LogOut, Radio, Trash2, Unlink, Check, MapPinOff, UserRound, type LucideIcon } from 'lucide-react-native';
import { useApp } from '../store';
import { inspectSharingMode, startSharing, stopSharing } from '../lib/location';
import { selectedLocationOption, type DeviceSharingMode, type LocationOption } from '../lib/locationSelection';
import { Body, Button, CloseRow, Heading, IconButton } from '../components/ui';
import { locationState, relativeTime } from '../domain';

type Pane = 'profile' | 'notifications' | 'appearance' | 'wallpaper' | 'language' | 'location' | 'privacy' | 'account';
const paneLabels = {
  profile:'Profiller', notifications:'Bildirimler', appearance:'Görünüm', wallpaper:'Sohbet arka planı', language:'Dil / Language',
  location:'Konum paylaşımı', privacy:'Gizlilik ve destek', account:'Hesap',
} as const satisfies Record<Pane,string>;
const paneIcons = {profile:UserRound,notifications:Bell,appearance:Palette,wallpaper:Palette,language:Globe,
  location:MapPin,privacy:ShieldCheck,account:KeyRound} satisfies Record<Pane,LucideIcon>;

export default function Settings({ close }: { close: () => void }) {
  const C = useColors();
  const card = makecard(C);

  const { t, language } = useTranslation();
  const app = useApp();
  const profiles = usePairProfiles();
  const hasNotifications = !app.preview && !!app.session?.user.emailVerified && !!app.coupleId && app.data.members.length === 2;
  const [pane, setPane] = useState<Pane>();
  const [editingProfile, setEditingProfile] = useState(false);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState<'disconnect' | 'delete' | null>(null);
  const back = React.useCallback(() => {
    if (busy) return;
    if (confirm) { setConfirm(null); return; }
    setEditingProfile(false);
    setNote('');
    setPane(pane === 'wallpaper' ? 'appearance' : undefined);
  }, [busy, confirm, pane]);
  useEffect(() => {
    if (!pane) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => subscription.remove();
  }, [back, pane]);
  const own = app.data.locations.find(l => l.user_id === app.userId);
  const { userId, coupleId, preview } = app;
  const cloudVersion = own?.version;
  const cloudSharing = !!own?.sharing;
  const scope = JSON.stringify([userId, coupleId, cloudSharing, cloudVersion]);
  const [modeState, setModeState] = useState<{ scope: string; mode: DeviceSharingMode }>();
  useEffect(() => {
    if (pane !== 'location' || preview || busy || !coupleId) return;
    let current = true;
    let checkId = 0;
    const check = () => {
      const id = ++checkId;
      setModeState(undefined);
      void inspectSharingMode({ userId, coupleId }, cloudVersion).then(mode => {
        if (current && id === checkId) setModeState({ scope, mode });
      }).catch(() => { /* Unknown is not shown as an active mode. */ });
    };
    check();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') check(); });
    return () => { current = false; subscription.remove(); };
  }, [userId, coupleId, preview, busy, cloudVersion, scope, pane]);
  const deviceMode = !coupleId ? 'idle' : modeState?.scope === scope ? modeState.mode : undefined;
  const activeMode = preview || busy ? undefined : selectedLocationOption(cloudSharing, deviceMode);
  const run = async (work: () => Promise<void>) => { setBusy(true); setNote(''); try { await work(); } catch (e) { setNote(errorSource(e)); } finally { setBusy(false); } };
  const start = async (background: boolean) => {
    if (!app.coupleId) return;
    const result = await startSharing({ userId: app.userId, coupleId: app.coupleId }, () => void app.refresh(), background, language);
    setNote(result); await app.refresh();
  };
  const modes = [
    { id: 'foreground', title: t("Uygulama açıkken paylaş"), icon: MapPin, apply: () => start(false) },
    { id: 'background', title: t("Arka planda da paylaş"), icon: Radio, apply: () => start(true) },
    { id: 'off', title: activeMode === 'off' ? t("Paylaşım kapalı") : t("Konum paylaşımını durdur"), icon: MapPinOff,
      apply: async () => { await stopSharing(); await app.refresh(); setNote('Konum paylaşımın durduruldu.'); } },
  ] satisfies { id: LocationOption; title: string; icon: typeof MapPin; apply: () => Promise<void> }[];
  const ownMember = app.data.members.find(member => member.user_id === userId && member.couple_id === coupleId);
  const profileAvailable = !!ownMember && app.data.members.length === 2;
  const profileName = profiles.names[userId] || t('Sen');
  const groups:Pane[][] = [
    ['appearance','notifications','language'],
    ['privacy','location','account'],
  ];
  return <ScrollView key={pane ?? 'settings'} keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ width:'100%', maxWidth:680, alignSelf:'center', padding:20, gap:14 }}>
    {pane ? <View style={{ flexDirection:'row',alignItems:'center',gap:11,paddingBottom:4 }}>
      <IconButton icon={ArrowLeft} label={t('Geri')} onPress={back}/>
      <View style={{ flex:1 }}><Heading size={23}>{t(paneLabels[pane])}</Heading></View>
    </View> : <CloseRow title={t("Profil ve ayarlar")} close={busy ? () => {} : close} />}
    {!pane && <>
      {profileAvailable && ownMember && <Pressable testID="settings-profile" accessibilityRole="button"
        accessibilityLabel={t('Profiller')} onPress={() => setPane('profile')}
        style={({pressed}) => ({alignItems:'center',gap:8,paddingHorizontal:18,paddingVertical:18,opacity:pressed ? .72 : 1})}>
        <PairAvatar member={ownMember} size={76}/>
        <Text style={{color:C.ink,fontSize:25,fontWeight:'700',textAlign:'center'}}>{profileName}</Text>
        <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
          <Body muted>{t('Profiller')}</Body><ChevronRight size={14} color={C.muted}/>
        </View>
      </Pressable>}
      {groups.map(group => <View key={group[0]} style={{backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:16,overflow:'hidden'}}>
        {group.map((entry,index) => {
          const Icon=paneIcons[entry];
          return <Pressable key={entry} testID={'settings-row-'+entry} accessibilityRole="button"
            onPress={() => setPane(entry)} style={({pressed}) => ({minHeight:52,paddingHorizontal:13,paddingVertical:9,
              flexDirection:'row',alignItems:'center',gap:11,borderTopWidth:index?StyleSheet.hairlineWidth:0,
              borderColor:C.line,backgroundColor:pressed?C.cream:C.white})}>
            <View style={{alignItems:'center',justifyContent:'center',width:31,height:31,borderRadius:9,backgroundColor:C.cream}}><Icon size={17} color={C.ink}/></View>
            <Text style={{flex:1,color:C.ink,fontSize:15,fontWeight:'600'}}>{t(paneLabels[entry])}</Text>
            <ChevronRight size={16} color={C.muted}/>
          </Pressable>;
        })}
      </View>)}
      {app.preview && <Body muted>{t('Yerel önizleme')}</Body>}
    </>}
    {pane === 'profile' && app.data.members.length === 2 && <View style={card}>
      <Heading size={23}>{t("Profiller")}</Heading>
      {app.data.members.filter(member => member.couple_id === coupleId && pairAvatar(member)).map(member =>
        <View key={member.user_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <PairAvatar member={member} size={34} />
          <Body>{profileLabel(member.user_id, userId, profiles.names, profiles.nickname, t(member.user_id === userId ? "Sen" : "Partnerin"))}{profiles.values[member.user_id]?.kind === 'photo' ? ''
            : ' · ' + (profiles.values[member.user_id]?.kind === 'Rex' || profiles.values[member.user_id]?.kind === 'Teddy'
              ? profiles.values[member.user_id].kind : pairAvatar(member))}</Body>
        </View>)}
      {profiles.enabled && <Button title={t("Profilini düzenle")} secondary onPress={() => setEditingProfile(x => !x)} />}
      {editingProfile && <ProfileEditor key={JSON.stringify([userId, coupleId])} />}
      {profiles.nicknameReady && <PrivatePartnerNickname key={JSON.stringify([userId, coupleId, app.data.members.find(m => m.couple_id === coupleId && m.user_id !== userId)?.user_id])} />}
    </View>}
    {pane === 'language' && <LanguageSelector />}
    {pane === 'appearance' && <AppearanceSettings onWallpapers={() => setPane('wallpaper')} />}
    {pane === 'wallpaper' && <AppearanceSettings wallpaperOnly />}
    {pane === 'notifications' && (hasNotifications && supportsChatPush && app.coupleId
      ? <>
          <ChatPushSettings key={JSON.stringify([app.userId, app.coupleId])} uid={app.userId} pairId={app.coupleId} />
          {!hasPushToneSettings && <View style={card}><Heading size={18}>{t('Bildirim sesi')}</Heading>
            <Body muted>{t('Ses seçimi bu sürümde etkin değil.')}</Body></View>}
        </>
      : <View style={card}>
          <Heading size={18}>{t('Mesaj bildirimleri')}</Heading>
          <Body muted>{app.preview ? t('Önizlemede bildirim gönderilmez.')
            : !supportsChatPush ? t('Bildirimler bu sürümde etkin değil.')
            : t('Bildirim ayarlarını kullanmak için doğrulanmış bir hesapla eşleş.')}</Body>
          <Heading size={18}>{t('Bildirim sesi')}</Heading>
          <Body muted>{t('Ses seçimi şu anda kullanılamıyor.')}</Body>
        </View>)}
    {pane === 'location' && <View style={card}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><Radio size={20} color={C.green} /><Heading size={23}>{t("Konum paylaşımı")}</Heading></View>
      <Body>{app.preview ? t("Örnek konumlar · canlı değil") : !activeMode && locationState(own) === 'off' ? (busy ? t("Konum paylaşım ayarı güncelleniyor…") : t("Konum paylaşım durumu doğrulanamadı.")) : locationState(own) === 'off' ? t("Paylaşımın kapalı") : locationState(own) === 'stale' ? t("Konumun eski · bağlantını kontrol et") : t("Son konumun partnerinle paylaşılıyor")}</Body>
      {own?.sharing && !app.preview && <Body muted>{t("Son ölçüm:")}{' '}{relativeTime(own.captured_at, undefined, language)}{t(". Doğruluk:")}{' '}{own.accuracy ? t("yaklaşık {0} m", Math.round(own.accuracy)) : t("bilinmiyor")}.</Body>}
      <Body muted>{t("Yalnızca eşleştiğin kişi konumunu görür. Paylaşımı istediğin an durdurabilirsin. Canlı konum geçmişi tutulmaz; son ölçüm saklanır.")}</Body>
      {!app.preview && <Body muted>{t("Anı notu yazmak, konum paylaşımını açmaz.")}</Body>}
      <View accessibilityRole="radiogroup" style={{ gap: 9 }}>
        {modes.map(mode => {
          const active = mode.id === activeMode;
          const disabled = preview || busy || !coupleId;
          const ink = active ? C.white : C.pink;
          return <Pressable key={mode.id} accessibilityRole="radio"
            accessibilityState={{ checked: active, disabled, busy }} disabled={disabled}
            onPress={() => { if (!active) void run(mode.apply); }}
            style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13,
              paddingVertical: 9, borderRadius: 15, backgroundColor: active ? C.pink : C.pale, opacity: disabled && !active ? 0.62 : 1 }}>
            <mode.icon size={17} color={ink} />
            <Text style={{ flex: 1, fontSize: 13, color: ink, fontWeight: active ? '700' : '600' }}>{mode.title}</Text>
            {active && <Check size={17} color={ink} />}
          </Pressable>;
        })}
      </View>
      <Body muted style={{ fontSize: 11 }}>{t("iOS arka plan paylaşımı için geliştirme derlemesi ve “Her Zaman” izni gerekir. Güncellemeler kesintisiz takip garantisi vermez. Uygulama zorla kapatılırsa güncellemeler durabilir. Eski ölçümler haritada soluk görünür.")}</Body>
    </View>}
    {pane === 'privacy' && <>
    <PairStatusSettings />
    <View style={card}><View style={{ flexDirection: 'row', gap: 9, alignItems: 'center' }}><ShieldCheck color={C.pink} size={20} /><Heading size={23}>{t("İkinizin özel alanı")}</Heading></View><Body muted>{t("Mesajlar, anı notları ve konumlar Firebase erişim kurallarıyla korunur. Mesajlar uçtan uca şifreli değildir. Eşleşmeyi bitirmek ortak alana erişimi iki kişi için de sonlandırır.")}</Body><Body muted style={{ fontSize: 11 }}>{t("Davet kodunu yalnızca partnerinle paylaş. Mesajlar ve notlar herkese açık değildir.")}</Body></View>
    <View style={card}><Heading size={23}>{t("Gizlilik ve destek")}</Heading><Button title={t("Gizlilik politikası")} secondary onPress={() => router.push('/legal')} /><Button title={t("Kullanım koşulları")} secondary onPress={() => router.push({ pathname: '/legal', params: { page: 'terms' } })} /><Button title={t("İçerik bildir / partneri engelle")} secondary onPress={() => router.push('/report')} /></View>
    </>}
    {pane === 'account' && <>
    <View style={{ gap: 10 }}><Body muted>{app.preview ? t("Hesap kullanılmıyor") : app.session?.user.email}</Body><Button title={app.preview ? t("Önizlemeden çık") : t("Çıkış yap")} secondary icon={LogOut} busy={busy} onPress={() => void run(async () => { await app.exit(); close(); })} />
      {app.preview && <Button title={t("Boş başlangıcı dene")} secondary onPress={() => void run(async () => { await app.openPreview(true); close(); })} />}
      <Button title={t("Eşleşmeyi bitir")} secondary icon={Unlink} disabled={busy} onPress={() => setConfirm('disconnect')} /><Button title={app.preview ? t("Yerel önizleme verisini sil") : t("Hesabımı sil")} secondary icon={Trash2} disabled={busy} onPress={() => setConfirm('delete')} />
    </View>
    {confirm && <View style={[card, { borderColor: C.pink }]}><Heading size={22}>{confirm === 'delete' ? t("Hesabın silinsin mi?") : t("Eşleşme bitsin mi?")}</Heading><Body>{app.preview ? t("Önizlemede oluşturduğun içerikler silinir.") : confirm === 'delete' ? t("Hesabın ve kendi mesajların, anı notların ve son konumun silinir. Ortak alan iki kişi için kapanır. Bu işlem geri alınamaz.") : t("Ortak anı, sohbet ve konum alanına erişim iki kişi için de kapanır. Bu işlem geri alınamaz.")}</Body><Button title={t("Evet, devam et")} icon={Check} busy={busy} onPress={() => void run(async () => { if (confirm === 'delete') await app.deleteAccount(); else await app.disconnect(); close(); })} /><Button title={t("Vazgeç")} secondary disabled={busy} onPress={() => setConfirm(null)} /></View>}
    </>}
    {!!note && <Body style={{ color: C.pink }}>{t(note)}</Body>}
    {!pane && <Text style={{ color: C.muted, fontSize: 10, textAlign: 'center' }}>{['Biz Bize',Constants.expoConfig?.version].filter(Boolean).join(' · ')}{'\n'}{t(app.sync)}</Text>}
  </ScrollView>;
}
const makecard = (C: ThemeColors) => ({ backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 21, padding: 19, gap: 13 } as const);


function PrivatePartnerNickname() {
  const C = useColors();
  const { t } = useTranslation();
  const { nickname, saveNickname } = usePairProfiles();
  const [draft, setDraft] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function save(value: string) {
    setBusy(true); setFailed(false);
    try { await saveNickname(value); setDraft(undefined); }
    catch { setFailed(true); }
    finally { setBusy(false); }
  }
  return <View style={{ gap: 8, marginTop: 12 }}>
    <Heading size={17}>{t('Partnerinin takma adı')}</Heading>
    <Body muted>{t('Bu takma ad yalnızca bu cihazda görünür.')}</Body>
    <TextInput accessibilityLabel={t('Partnerinin takma adı')} testID="profile-private-partner-nickname"
      editable={!busy} maxLength={40} value={draft ?? nickname ?? ''} onChangeText={setDraft}
      style={{ color: C.ink, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 10 }} />
    {draft !== undefined && <Button title={t('Takma adı kaydet')} busy={busy} onPress={() => void save(draft)} />}
    {!!nickname && <Button title={t('Takma adı kaldır')} disabled={busy} secondary onPress={() => void save('')} />}
    {failed && <Body style={{ color: C.pink }}>{t('Takma ad kaydedilemedi.')}</Body>}
  </View>;
}
