import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, ChevronDown, ChevronUp, Globe2, Settings2 } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from '../i18n/provider';
import { languages } from '../i18n/languages';
import { Body, IconButton } from './ui';
import { useColors } from './AppearanceProvider';

export function LanguageSelector() {
  const C = useColors();
  const { language, setLanguage, t } = useTranslation();
  const active = languages.find(item => item.id === language) ?? languages[0];
  const [expanded, setExpanded] = useState(false);
  const Chevron = expanded ? ChevronUp : ChevronDown;
  return <View style={{ gap: 7, padding: 13, borderRadius: 17, borderWidth: 1, borderColor: C.line, backgroundColor: C.white }}>
    <Body muted>{t('Uygulama dili')}</Body>
    <Pressable testID="settings-language-dropdown" accessibilityRole="button"
      accessibilityLabel={t('Uygulama dili') + ': ' + active.name}
      accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)}
      style={{ minHeight: 48, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: C.pale }}>
      <Globe2 size={19} color={C.pink} />
      <Text accessibilityLanguage={active.locale} style={{ flex: 1, color: C.ink, fontWeight: '700', writingDirection: language === 'ar' ? 'rtl' : 'ltr', textAlign: language === 'ar' ? 'right' : 'left' }}>{active.name}</Text>
      <Chevron size={17} color={C.pink} />
    </Pressable>
    {expanded && <View accessibilityRole="radiogroup">
      {languages.map(item => {
        const selected = item.id === language;
        return <Pressable key={item.id} testID={'settings-language-' + item.id} accessibilityRole="radio"
          accessibilityState={{ checked: selected }} accessibilityLanguage={item.locale} accessibilityLabel={item.name}
          onPress={() => { setLanguage(item.id); setExpanded(false); }}
          style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, backgroundColor: selected ? C.cream : C.white }}>
          <Text style={{ flex: 1, color: C.ink, writingDirection: item.id === 'ar' ? 'rtl' : 'ltr', textAlign: item.id === 'ar' ? 'right' : 'left', fontWeight: selected ? '700' : '400' }}>{item.name}</Text>
          {selected && <Check size={18} color={C.pink} />}
        </Pressable>;
      })}
    </View>}
  </View>;
}

// Before sign-in/pairing, the settings sheet exposes only language selection, not account controls.
export function LanguageSettingsShortcut() {
  const { t } = useTranslation();
  const router = useRouter();
  return <View style={{ alignSelf: 'flex-end' }}><IconButton icon={Settings2} label={t('Ayarlar')} onPress={() => router.push('/settings')} /></View>;
}
