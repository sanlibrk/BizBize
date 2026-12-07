import { english } from './catalog';

export type Language = 'tr' | 'en';
export const LANGUAGE_KEY = 'bizbize.language.v1';
export const DEFAULT_LANGUAGE: Language = 'tr';

export function parseLanguage(setting: string | null): Language {
  return setting === 'en' ? 'en' : DEFAULT_LANGUAGE;
}

export function intlLocale(language: Language) { return language === 'en' ? 'en-US' : 'tr-TR'; }

const errorCopy: Readonly<Record<string, string>> = {
  'permission-denied': 'Bu işlemi yapma iznin yok.',
  unauthenticated: 'Önce giriş yap.',
  unavailable: 'Bağlantı kurulamadı. Tekrar dene.',
  cancelled: 'İşlem iptal edildi.',
  'deadline-exceeded': 'İşlem zamanında tamamlanamadı. Tekrar dene.',
  'invalid-argument': 'Girilen bilgileri kontrol et.',
  'failed-precondition': 'İşlem şu anda kullanılamıyor.',
  'resource-exhausted': 'Çok fazla deneme. Biraz sonra tekrar dene.',
  'not-found': 'Kayıt bulunamadı.',
  'email-already-in-use': 'Bu e-posta kayıtlı. Giriş yapmayı dene.',
  'network-request-failed': 'Firebase bağlantısı kurulamadı. İnternet veya emülatör bağlantısını kontrol et.',
};

/** Only for app copy and known service messages, never arbitrary messages or other user content. */
export function translate(language: Language, source: string, ...values: Array<string | number>): string {
  const message = language === 'en' && Object.hasOwn(english, source) ? english[source] : source;
  return message.replace(/\{(\d+)\}/g, (matched, index: string) => values[Number(index)]?.toString() ?? matched);
}

export function errorSource(error: unknown, fallback = 'İşlem tamamlanamadı.') {
  const { message, code } = error instanceof Error ? error as Error & { code?: string } : {};
  return message && Object.hasOwn(english, message)
    ? message
    : typeof code === 'string' && Object.hasOwn(errorCopy, code.split('/').pop() ?? '')
      ? errorCopy[code.split('/').pop()!]
      : fallback;
}
