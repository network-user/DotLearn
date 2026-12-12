import { useEffect, useState } from 'react';

export interface InterviewResource {
  article?: string;
  exercises?: string;
  title?: string;
  category?: string;
  stage?: string;
}

export type InterviewCatalog = Record<number, InterviewResource>;

declare const __INTERVIEW_CATALOGS__: Record<string, string>;
const entrypoints = typeof __INTERVIEW_CATALOGS__ === 'undefined' ? {} : __INTERVIEW_CATALOGS__;
const catalogs = new Map<string, Promise<InterviewCatalog>>();

export const interviewAsset = async <T>(key: string): Promise<T> => {
  if (!/^[a-zA-Z0-9.-]+-[a-f0-9]{20}\.js$/.test(key)) throw new Error('Bad interview asset');
  const path = import.meta.env.BASE_URL + 'assets/interview/' + key;
  return (await import(/* @vite-ignore */ path)).default as T;
};

export const loadInterviewCatalog = (locale: string): Promise<InterviewCatalog> => {
  if (!Object.hasOwn(entrypoints, locale)) return Promise.resolve({});
  const inFlight = catalogs.get(locale);
  if (inFlight) return inFlight;
  const pending = interviewAsset<InterviewCatalog>(entrypoints[locale]!).catch((error) => {
    catalogs.delete(locale);
    throw error;
  });
  catalogs.set(locale, pending);
  return pending;
};

export const useInterviewCatalog = (locale: string): InterviewCatalog | undefined => {
  const [loaded, setLoaded] = useState<{
    locale: string;
    data: InterviewCatalog;
  }>();
  useEffect(() => {
    let cancelled = false;
    void loadInterviewCatalog(locale)
      .then((data) => {
        if (!cancelled) setLoaded({ locale, data });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [locale]);
  return loaded?.locale === locale ? loaded.data : undefined;
};

export const interviewAssetKey = async (
  id: number,
  locale: string,
  type: 'article' | 'exercises',
): Promise<string | undefined> => {
  const fallback = locale === 'ru' ? [] : ['en', 'ru'];
  for (const language of new Set([locale, ...fallback])) {
    const key = (await loadInterviewCatalog(language))[id]?.[type];
    if (key) return key;
  }
  return undefined;
};
