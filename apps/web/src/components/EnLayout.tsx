import { useEffect, useState } from 'react';

import { Outlet } from '@tanstack/react-router';
import { I18nextProvider } from 'react-i18next';

import { ForcedContentLanguageContext } from '@/lib/forced-language';
import i18n, { ensureLanguageResources, getInterfaceLanguage, syncHtmlLanguage } from '@/lib/i18n';

const enI18n = i18n.cloneInstance({ lng: 'en' });

export const EnLayout = () => {
  const [failed, setFailed] = useState(false);
  const [resourcesReady, setResourcesReady] = useState(() =>
    i18n.hasResourceBundle('en', 'common'),
  );

  useEffect(() => {
    syncHtmlLanguage('en');
    return () => {
      syncHtmlLanguage(getInterfaceLanguage());
    };
  }, []);

  useEffect(() => {
    if (resourcesReady || failed) return;
    let active = true;
    void ensureLanguageResources('en')
      .then(() => {
        if (active) setResourcesReady(true);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [resourcesReady, failed]);

  if (failed) {
    return (
      <button type="button" onClick={() => setFailed(false)}>
        {i18n.t('common:languageLoadFailed')} · {i18n.t('common:tryAgain')}
      </button>
    );
  }
  if (!resourcesReady) {
    return null;
  }

  return (
    <ForcedContentLanguageContext.Provider value="en">
      <I18nextProvider i18n={enI18n}>
        <Outlet />
      </I18nextProvider>
    </ForcedContentLanguageContext.Provider>
  );
};
