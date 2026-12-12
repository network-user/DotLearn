import { useId, useState } from 'react';

import { useNavigate, useRouterState } from '@tanstack/react-router';
import { Check, Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import {
  LANGUAGE_NAMES,
  SUPPORTED_LANGUAGES,
  getInterfaceLanguage,
  normalizeLocale,
} from '@/lib/i18n';
import { applyLanguageSelection, routeLanguageFromPathname } from '@/lib/localized-routes';
import { topicHasEn } from '@/lib/topics';

import { NavigationPanel } from './NavigationPanel';

interface LanguageSwitcherProps {
  variant?: 'compact' | 'full';
}

const TOPIC_PATH_PATTERN = /^\/(?:en\/)?topics\/([^/]+)\/?$/;

export const LanguageSwitcher = ({ variant = 'compact' }: LanguageSwitcherProps) => {
  const { t } = useTranslation('common');
  const id = useId();
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { pathname, search, hash } = useRouterState({ select: (state) => state.location });
  const current = routeLanguageFromPathname(pathname) === 'en' ? 'en' : getInterfaceLanguage();
  const topic = TOPIC_PATH_PATTERN.exec(pathname)?.[1];
  const englishContent = !topic || topicHasEn(topic);
  const compact = variant === 'compact';

  const handleChange = async (value: string): Promise<void> => {
    const lang = normalizeLocale(value);
    if (!lang || busy) return;
    setBusy(true);
    try {
      await applyLanguageSelection(lang, { pathname, search, hash, navigate, englishContent });
      if (topic && !englishContent && lang === 'en') toast.info(t('noEnglishHint', { lng: lang }));
      if (compact && !topic && lang !== 'en' && lang !== 'ru') {
        toast.info(t('settings:language.description', { lng: lang }));
      }
    } catch {
      toast.error(t('languageLoadFailed'));
    } finally {
      setBusy(false);
    }
  };

  if (compact) {
    return (
      <NavigationPanel
        title={t('languageLabel')}
        trigger={
          <button
            type="button"
            data-nav-trigger="language"
            aria-label={t('languageLabel') + ' · ' + LANGUAGE_NAMES[current]}
            title={LANGUAGE_NAMES[current]}
            aria-busy={busy}
            className="dl-action inline-flex gap-1 text-xs font-semibold min-[440px]:px-2.5"
            data-glass="nav"
          >
            <Languages aria-hidden size={16} className="hidden min-[440px]:block" />
            <span aria-hidden dir="ltr">
              {current.slice(0, 2).toUpperCase()}
            </span>
          </button>
        }
      >
        {(close) =>
          SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang}
              type="button"
              data-nav-choice={lang}
              aria-pressed={lang === current}
              disabled={busy}
              onClick={() => {
                close();
                if (lang !== current) void handleChange(lang);
              }}
            >
              <span aria-hidden className="dl-nav-code" dir="ltr">
                {lang.slice(0, 2).toUpperCase()}
              </span>
              <bdi lang={lang} dir="auto">
                {LANGUAGE_NAMES[lang]}
              </bdi>
              {lang === current && <Check size={17} className="ms-auto" aria-hidden />}
            </button>
          ))
        }
      </NavigationPanel>
    );
  }

  return (
    <label htmlFor={id} className="block w-full">
      <select
        id={id}
        aria-label={t('languageLabel')}
        title={LANGUAGE_NAMES[current]}
        value={current}
        disabled={busy}
        aria-busy={busy}
        onChange={(event) => void handleChange(event.target.value)}
        className="w-full rounded-lg border border-border-base bg-surface px-3 py-3 text-sm text-fg focus-visible:ring-2 focus-visible:ring-accent"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang} value={lang} lang={lang} dir="auto">
            {LANGUAGE_NAMES[lang]}
          </option>
        ))}
      </select>
    </label>
  );
};
