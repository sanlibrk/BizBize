import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebase } from '../lib/firebase';
import { DEFAULT_LANGUAGE, intlLocale, LANGUAGE_KEY, parseLanguage, translate, type Language } from './translate';

const LanguageContext = createContext({
  language: DEFAULT_LANGUAGE,
  setLanguage: (_language: Language) => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, update] = useState<Language>(DEFAULT_LANGUAGE);
  const [loaded, setLoaded] = useState(false);
  const pending = useRef(Promise.resolve());

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(LANGUAGE_KEY).then(value => {
      if (mounted) update(parseLanguage(value));
    }).catch(() => {}).finally(() => { if (mounted) setLoaded(true); });
    return () => { mounted = false; };
  }, []);

  const context = useMemo(() => ({
    language,
    setLanguage: (next: Language) => {
      update(next);
      pending.current = pending.current.then(() => AsyncStorage.setItem(LANGUAGE_KEY, next)).catch(() => {});
    },
  }), [language]);

  // The client sends this hint with verification and password-reset email requests.
  useEffect(() => { if (firebase) firebase.auth.languageCode = language; }, [language]);

  return loaded ? <LanguageContext.Provider value={context}>{children}</LanguageContext.Provider> : null;
}

export function useTranslation() {
  const { language, setLanguage } = useContext(LanguageContext);
  const t = (source: string, ...values: Array<string | number>) => translate(language, source, ...values);
  return { language, locale: intlLocale(language), setLanguage, t };
}
