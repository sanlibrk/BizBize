import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from '../i18n/provider';
import { Check } from 'lucide-react-native';
import { C } from './ui';

export function LanguageSelector() {
  const { language, setLanguage, t } = useTranslation();
  return <View style={{ gap: 5 }}>
    <Text style={{ color: C.muted, fontSize: 12 }}>{t('Dil / Language')}</Text>
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      {([['tr', 'Türkçe'], ['en', 'English'], ['de', 'Deutsch']] as const).map(([id, label]) =>
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityState={{ selected: language === id }}
          accessibilityLanguage={id}
          onPress={() => setLanguage(id)}
          style={{
            paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 6, borderRadius: 14,
            borderWidth: 1, borderColor: language === id ? C.pink : C.line,
            backgroundColor: language === id ? C.pink : C.white,
          }}
        >{language === id && <Check size={14} color={C.white} />}<Text style={{ color: language === id ? C.white : C.ink, fontWeight: language === id ? '700' : '400' }}>{label}</Text></Pressable>
      )}
    </View>
  </View>;
}
