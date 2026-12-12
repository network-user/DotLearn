import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

import { afterEach, expect, it, vi } from 'vitest';

import i18n, { setLanguage, SUPPORTED_LANGUAGES } from '@/lib/i18n';

import { RepositoryLink } from './RepositoryLink';

afterEach(async () => {
  vi.unstubAllGlobals();
  await setLanguage('ru');
  window.localStorage.clear();
});

it.each(SUPPORTED_LANGUAGES)('names the project repository shortcut in %s', async (locale) => {
  await setLanguage(locale);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    act(() => root.render(createElement(RepositoryLink)));
    const link = host.querySelector('a');
    const label = i18n.getResource(locale, 'common', 'github');
    expect(label).toBeTruthy();
    expect(link?.getAttribute('aria-label')).toBe(label + ' · GitHub');
    expect(link?.href).toBe('https://github.com/network-user/DotLearn');
    expect(link?.target).toBe('_blank');
    expect(link?.relList.contains('noopener')).toBe(true);
    expect(link?.relList.contains('noreferrer')).toBe(true);
    expect(link?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  } finally {
    act(() => root.unmount());
  }
});
