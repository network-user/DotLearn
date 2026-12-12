import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

import { afterEach, describe, expect, it, vi } from 'vitest';

import i18n, {
  SUPPORTED_LANGUAGES,
  ensureLanguageResources,
  getCurrentLanguage,
  getInterfaceLanguage,
  normalizeLocale,
  preferredLanguage,
  setLanguage,
  syncHtmlLanguage,
} from './i18n';
import { applyLanguageSelection, localizedPathForLanguage } from './localized-routes';
import { Seo } from './seo';

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  await setLanguage('ru');
  window.localStorage.clear();
});

describe('UI language resolution', () => {
  it.each([
    ['es-MX', 'es'],
    ['pt_BR', 'pt'],
    [' FR-ca ', 'fr'],
    ['ar-EG', 'ar'],
    ['en-GB-u-hc-h12', 'en'],
    ['zh', 'zh-Hans'],
    ['zh_CN', 'zh-Hans'],
    ['zh-hans-SG', 'zh-Hans'],
    ['zh-TW', undefined],
    ['zh-Hant', undefined],
    ['../fr', undefined],
    ['unknown', undefined],
    ['constructor', undefined],
  ])('normalizes %s safely', (tag, result) => expect(normalizeLocale(tag)).toBe(result));

  it('prefers an explicit choice, then the first supported browser preference', () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['fi-FI', 'ja-JP', 'en-US']);
    expect(preferredLanguage()).toBe('ja');
    window.localStorage.setItem('dotlearn:language', 'es-CO');
    expect(preferredLanguage()).toBe('es');
    window.localStorage.setItem('dotlearn:language', '../../invalid');
    expect(preferredLanguage()).toBe('ja');
  });

  it('works when site storage is blocked', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['tr-TR']);
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    expect(preferredLanguage()).toBe('tr');
    await setLanguage('ko');
    expect(getInterfaceLanguage()).toBe('ko');
  });

  it('loads one selected bundle, not all other locales', async () => {
    expect(i18n.hasResourceBundle('ar', 'home')).toBe(false);
    await Promise.all([ensureLanguageResources('pt'), ensureLanguageResources('pt')]);
    expect(i18n.hasResourceBundle('pt', 'home')).toBe(true);
    expect(i18n.hasResourceBundle('ar', 'home')).toBe(false);
    expect(i18n.hasResourceBundle('en', 'home')).toBe(true);
  });

  it('keeps interface choice and the lesson language independent', async () => {
    const labels = new Set<string>();
    for (const language of SUPPORTED_LANGUAGES) {
      await setLanguage(language);
      expect(getInterfaceLanguage()).toBe(language);
      expect(document.documentElement.lang).toBe(language);
      expect(document.documentElement.dir).toBe(language === 'ar' ? 'rtl' : 'ltr');
      expect(window.localStorage.getItem('dotlearn:language')).toBe(language);
      expect(getCurrentLanguage()).toBe(language === 'ru' ? 'ru' : 'en');
      labels.add(i18n.t('home:title'));
      expect(i18n.t('home:available', { count: 42 })).toContain('42');
    }
    expect(labels.size).toBe(SUPPORTED_LANGUAGES.length);
  });

  it('uses the English fallback for untranslated admin tools, never a fake localized bundle', async () => {
    await setLanguage('ja');
    expect(i18n.hasResourceBundle('ja', 'admin')).toBe(false);
    expect(i18n.t('admin:subtitle')).toEqual(i18n.t('admin:subtitle', { lng: 'en' }));
  });

  it('ignores a stale language request and restores LTR when leaving Arabic', async () => {
    await Promise.all([setLanguage('ar'), setLanguage('tr')]);
    expect(getInterfaceLanguage()).toBe('tr');
    expect(document.documentElement.dir).toBe('ltr');
    expect(window.localStorage.getItem('dotlearn:language')).toBe('tr');
  });

  it('keeps content metadata separate when a lesson loads or rerenders in Arabic UI', async () => {
    await setLanguage('ar');
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const root = createRoot(document.createElement('div'));
    try {
      for (const lang of ['ru', 'en'] as const) {
        await act(async () => {
          root.render(createElement(Seo, { lang }));
        });
        expect(document.documentElement.lang).toBe('ar');
        expect(document.documentElement.dir).toBe('rtl');
        expect(document.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBe(
          lang === 'en' ? 'en_US' : 'ru_RU',
        );
      }
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  });

  it('interpolates exercise counts, validation errors and lesson labels in all new locales', async () => {
    for (const lang of SUPPORTED_LANGUAGES) {
      if (lang === 'ru' || lang === 'en') continue;
      await setLanguage(lang);
      for (const count of [0, 1, 2, 3, 11, 101]) {
        const rows = i18n.t('runners:sql.rowsCount', { count });
        expect(rows).toContain(String(count));
        expect(rows).not.toEqual(i18n.t('runners:sql.rowsCount', { count, lng: 'en' }));
        expect(i18n.t('tracks:home.topicCount', { count })).toContain(String(count));
      }
      expect(i18n.t('runners:reasons.blanks-incorrect', { failed: 7 })).toContain('7');
      expect(i18n.t('runners:exercise.noRunner', { type: 'demo-task' })).toContain(
        '<code>demo-task</code>',
      );
      expect(i18n.t('topic:fallbackBanner', { language: 'demo-lang' })).toContain('demo-lang');
    }
  });

  it('does not persist forced English SEO route overrides', async () => {
    await setLanguage('ar');
    syncHtmlLanguage('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(preferredLanguage()).toBe('ar');
    syncHtmlLanguage(getInterfaceLanguage());
    expect(document.documentElement.dir).toBe('rtl');
  });
});

describe('UI-only locales', () => {
  it('leaves /en without losing the lesson slug, filter or anchor', async () => {
    const navigate = vi.fn();
    await applyLanguageSelection('de', {
      pathname: '/en/topics/python',
      search: { q: 'vars' },
      hash: 'loops',
      navigate,
    });
    expect(navigate).toHaveBeenCalledWith({
      to: '/topics/python',
      search: { q: 'vars' },
      hash: 'loops',
      replace: true,
    });
    expect(localizedPathForLanguage('/topics/python', 'de')).toBeUndefined();
    expect(localizedPathForLanguage('/enroll', 'pt')).toBeUndefined();
  });

  it('does not invent /en lesson URLs when only the original exists', async () => {
    const navigate = vi.fn();
    await applyLanguageSelection('en', {
      pathname: '/topics/russian-only',
      englishContent: false,
      navigate,
    });
    expect(navigate).not.toHaveBeenCalled();
    expect(getInterfaceLanguage()).toBe('en');
  });
});
