export const languages = [
  { id: 'tr', name: 'Türkçe', locale: 'tr-TR' },
  { id: 'en', name: 'English', locale: 'en-US' },
  { id: 'de', name: 'Deutsch', locale: 'de-DE' },
  { id: 'fr', name: 'Français', locale: 'fr-FR' },
  { id: 'ru', name: 'Русский', locale: 'ru-RU' },
  { id: 'ar', name: 'العربية', locale: 'ar-SA-u-ca-gregory' },
  { id: 'it', name: 'Italiano', locale: 'it-IT' },
  { id: 'es', name: 'Español', locale: 'es-ES' },
] as const;
export type Language = typeof languages[number]['id'];
export type PushLanguage = 'tr' | 'en' | 'de';

export function pushLanguage(language: Language): PushLanguage {
  return language === 'tr' || language === 'de' ? language : 'en';
}

export function isArabicScript(text: unknown): boolean {
  return typeof text === 'string' && /^[^\p{L}]*\p{Script=Arabic}/u.test(text);
}
