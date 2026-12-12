import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { setSettings, useSettings } from '@/lib/settings';
import { resolveTheme } from '@/lib/theme';

export const ThemeToggle = () => {
  const { t } = useTranslation('theme');
  const settings = useSettings();
  const isDark = resolveTheme(settings.themePreference) === 'dark';

  const toggle = (): void => {
    setSettings({ themePreference: isDark ? 'light' : 'dark' });
  };

  const label = isDark ? t('switchToLight') : t('switchToDark');
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      data-glass="nav"
      data-nav-trigger="theme"
      className="dl-action inline-flex"
    >
      {isDark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
    </button>
  );
};
