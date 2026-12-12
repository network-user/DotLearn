import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import ru from '../locales/ru.json';

import { SUPPORTED_LANGUAGES } from './material-languages';

export { SUPPORTED_LANGUAGES };
export type InterfaceLanguage = (typeof SUPPORTED_LANGUAGES)[number];
// Legacy URL and interview helpers still operate on the two original locales.
export type SupportedLanguage = 'ru' | 'en';
export const DEFAULT_LANGUAGE = 'ru';
export const LANGUAGE_NAMES: Record<InterfaceLanguage, string> = {
  ru: 'Русский',
  en: 'English',
  es: 'Español',
  pt: 'Português',
  fr: 'Français',
  de: 'Deutsch',
  ar: 'العربية',
  hi: 'हिन्दी',
  'zh-Hans': '简体中文',
  ja: '日本語',
  ko: '한국어',
  tr: 'Türkçe',
};

const STORAGE_KEY = 'dotlearn:language';

// Restrict dynamic imports to known files. Never interpolate a browser value.
const loaders = {
  en: () => import('../locales/en.json'),
  es: () => import('../locales/es.json'),
  pt: () => import('../locales/pt.json'),
  fr: () => import('../locales/fr.json'),
  de: () => import('../locales/de.json'),
  ar: () => import('../locales/ar.json'),
  hi: () => import('../locales/hi.json'),
  'zh-Hans': () => import('../locales/zh-Hans.json'),
  ja: () => import('../locales/ja.json'),
  ko: () => import('../locales/ko.json'),
  tr: () => import('../locales/tr.json'),
} satisfies Record<Exclude<InterfaceLanguage, 'ru'>, () => Promise<unknown>>;

export const normalizeLocale = (tag: unknown): InterfaceLanguage | undefined => {
  if (typeof tag !== 'string') return undefined;
  try {
    const { language, region, script } = new Intl.Locale(tag.trim().replaceAll('_', '-'));
    if (language === 'zh') {
      // Do not advertise a Simplified Chinese resource as Traditional.
      if ((script && script !== 'Hans') || (!script && ['HK', 'MO', 'TW'].includes(region ?? ''))) {
        return undefined;
      }
      return 'zh-Hans';
    }
    return SUPPORTED_LANGUAGES.find((item) => item === language);
  } catch {
    return undefined;
  }
};

export const preferredLanguage = (): InterfaceLanguage => {
  try {
    const saved = normalizeLocale(window.localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // Storage can be blocked even in a first-party browsing context.
  }
  if (typeof window !== 'undefined') {
    for (const tag of [...(window.navigator.languages ?? []), window.navigator.language]) {
      const language = normalizeLocale(tag);
      if (language) return language;
    }
  }
  return DEFAULT_LANGUAGE;
};

export const syncHtmlLanguage = (tag: string): void => {
  if (typeof document === 'undefined') return;
  const language = normalizeLocale(tag) ?? DEFAULT_LANGUAGE;
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
};

export const getInterfaceLanguage = (): InterfaceLanguage =>
  normalizeLocale(i18n.language) ?? DEFAULT_LANGUAGE;

// For bilingual resources only. Topics negotiate their own declared locales.
export const getCurrentLanguage = (): SupportedLanguage =>
  getInterfaceLanguage() === 'ru' ? 'ru' : 'en';

const pending = new Map<InterfaceLanguage, Promise<void>>();
const loadBundle = (lang: InterfaceLanguage): Promise<void> => {
  if (lang === 'ru' || i18n.hasResourceBundle(lang, 'common')) return Promise.resolve();
  const existing = pending.get(lang);
  if (existing) return existing;
  const request = loaders[lang]()
    .then(({ default: data }) => {
      for (const [namespace, messages] of Object.entries(data)) {
        i18n.addResourceBundle(lang, namespace, messages, true, true);
      }
    })
    .finally(() => pending.delete(lang));
  pending.set(lang, request);
  return request;
};

export const ensureLanguageResources = async (lang: InterfaceLanguage): Promise<void> => {
  if (lang !== 'ru' && lang !== 'en') {
    await Promise.all([loadBundle('en'), loadBundle(lang)]);
  } else {
    await loadBundle(lang);
  }
};

let selection = 0;
export const setLanguage = async (lang: InterfaceLanguage): Promise<void> => {
  const request = ++selection;
  await ensureLanguageResources(lang);
  if (request !== selection) return;
  await i18n.changeLanguage(lang);
  if (request !== selection) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Keep the new UI usable for the current page without storage.
  }
};

await i18n.use(initReactI18next).init({
  resources: { ru },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: { ru: [], en: ['ru'], default: ['en', 'ru'] },
  supportedLngs: [...SUPPORTED_LANGUAGES],
  load: 'currentOnly',
  interpolation: { escapeValue: false },
  returnNull: false,
});

i18n.on('languageChanged', syncHtmlLanguage);
const preferred = preferredLanguage();
const englishRoute =
  typeof window !== 'undefined' && /^\/en(?:\/|$)/.test(window.location.pathname);
try {
  await ensureLanguageResources(preferred);
  await i18n.changeLanguage(preferred);
} catch {
  // A stale or offline lazy chunk must not strand the whole application.
  // Don't overwrite the stored preference; reselecting it retries the import.
  await i18n.changeLanguage(DEFAULT_LANGUAGE);
}
if (englishRoute) {
  // The English content layout handles a failed load and offers a retry.
  await ensureLanguageResources('en').catch(() => undefined);
}
syncHtmlLanguage(englishRoute ? 'en' : getInterfaceLanguage());

export default i18n;
