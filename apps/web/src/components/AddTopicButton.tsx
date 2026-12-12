import { Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { NavigationPanel } from './NavigationPanel';

const githubRepoUrl = (import.meta.env.VITE_GITHUB_URL ?? '').trim().replace(/\/+$/, '');
const contributingUrl = githubRepoUrl ? `${githubRepoUrl}/blob/main/CONTRIBUTING.md` : '';

export const AddTopicButton = () => {
  const { t } = useTranslation('addTopic');
  return (
    <NavigationPanel
      title={t('button')}
      trigger={
        <button
          type="button"
          className="dl-add-topic inline-flex items-center justify-center rounded-full text-sm font-medium whitespace-nowrap"
          data-nav-trigger="add"
          aria-label={t('button')}
          title={t('button')}
        >
          <span className="hidden xl:inline">{t('button')}</span>
          <Plus aria-hidden size={19} className="xl:hidden" />
        </button>
      }
    >
      {(close) => (
        <>
          <Link to="/submit" data-nav-choice="" onClick={close}>
            <span>
              <span className="block font-medium">{t('suggest')}</span>
              <span className="block text-xs text-fg-muted mt-0.5">{t('suggestHint')}</span>
            </span>
          </Link>
          {contributingUrl ? (
            <a
              href={contributingUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-nav-choice=""
              onClick={close}
            >
              <span>
                <span className="block font-medium">{t('pr')}</span>
                <span className="block text-xs text-fg-muted mt-0.5">{t('prHint')}</span>
              </span>
            </a>
          ) : null}
        </>
      )}
    </NavigationPanel>
  );
};
