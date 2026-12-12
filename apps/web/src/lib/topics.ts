import { useSyncExternalStore } from 'react';

import {
  languageOfTopicFile,
  TopicManifestObject,
  type TopicConcept,
  type TopicLanguage,
  type TopicManifest,
} from '@dotlearn/contracts';
import type { ConceptBundle, TopicBundle } from '@dotlearn/lesson-engine';

import { listHiddenTopics } from './api-client';
import { useForcedContentLanguage } from './forced-language';
import i18n, { getInterfaceLanguage } from './i18n';
import { getSettings, useSettings } from './settings';
import manifestRecord from 'virtual:topic-manifests';

const manifests: Record<string, unknown> = manifestRecord;
const loadSource = () => import('./topic-source').then(({ source }) => source);

const rawCache = new Map<string, Promise<TopicBundle>>();
const cache = new Map<string, TopicBundle>();
const parsedManifests = new Map<string, TopicManifest>();
let cachedSlugs: string[] | undefined;

const manifestOf = (slug: string): TopicManifest | undefined => {
  const cached = parsedManifests.get(slug);
  if (cached) return cached;
  const raw = manifests[`/topics/${slug}/manifest.json`];
  if (raw === undefined) return undefined;
  const parsed = TopicManifestObject.parse(raw) as TopicManifest;
  parsedManifests.set(slug, parsed);
  return parsed;
};

export const topicTitleOf = (slug: string, language: TopicLanguage = 'ru'): string | undefined => {
  const manifest = manifestOf(slug);
  return manifest && topicTitle(manifest, language);
};

export const topicHasEn = (slug: string): boolean => {
  const manifest = manifests[`/topics/${slug}/manifest.json`] as
    | { availableLanguages?: unknown }
    | undefined;
  return Array.isArray(manifest?.availableLanguages)
    ? manifest.availableLanguages.includes('en')
    : false;
};

export const topicHref = (slug: string, lang: TopicLanguage): string =>
  lang === 'en' && topicHasEn(slug) ? `/en/topics/${slug}` : `/topics/${slug}`;

export const listTopicSlugs = async (): Promise<string[]> => {
  if (!cachedSlugs) {
    cachedSlugs = await (await loadSource()).list();
  }
  return cachedSlugs;
};

export const resolveContentLanguage = (): TopicLanguage => {
  const { contentLanguage } = getSettings();
  return contentLanguage === 'follow-ui' ? getInterfaceLanguage() : contentLanguage;
};

const subscribeToLocale = (listener: () => void): (() => void) => {
  i18n.on('languageChanged', listener);
  return () => {
    i18n.off('languageChanged', listener);
  };
};

export const useContentLanguage = (): TopicLanguage => {
  const forced = useForcedContentLanguage();
  const { contentLanguage } = useSettings();
  const locale = useSyncExternalStore<TopicLanguage>(
    subscribeToLocale,
    () => getInterfaceLanguage(),
    () => 'ru',
  );
  if (forced) return forced;
  return contentLanguage === 'follow-ui' ? locale : contentLanguage;
};

export const effectiveLanguage = (
  manifest: TopicManifest,
  requested: TopicLanguage = resolveContentLanguage(),
): TopicLanguage =>
  manifest.availableLanguages.includes(requested)
    ? requested
    : requested !== 'ru' && manifest.availableLanguages.includes('en')
      ? 'en'
      : manifest.primaryLanguage;

export const conceptTitle = (
  concept: Pick<TopicConcept, 'title' | 'titleEn' | 'titles'>,
  language: TopicLanguage,
): string =>
  language === 'ru'
    ? concept.title
    : ((language !== 'en' ? concept.titles?.[language] : undefined) ??
      concept.titleEn ??
      concept.title);

export const topicTitle = (
  manifest: Pick<TopicManifest, 'title' | 'titleEn' | 'titles'>,
  language: TopicLanguage,
): string =>
  language === 'ru'
    ? manifest.title
    : ((language !== 'en' ? manifest.titles?.[language] : undefined) ??
      manifest.titleEn ??
      manifest.title);

const filterConceptByLanguage = (
  concept: ConceptBundle,
  language: TopicLanguage,
): ConceptBundle => ({
  conceptId: concept.conceptId,
  theory: concept.theory.filter((file) => languageOfTopicFile(file.filename) === language),
  exercises: concept.exercises.filter((file) => languageOfTopicFile(file.filename) === language),
});

const filterBundleByLanguage = (bundle: TopicBundle, language: TopicLanguage): TopicBundle => ({
  manifest: bundle.manifest,
  concepts: bundle.concepts.map((concept) => filterConceptByLanguage(concept, language)),
});

const loadRawBundle = (slug: string, language?: TopicLanguage): Promise<TopicBundle> => {
  const cacheKey = language ? `${slug}::${language}` : slug;
  const cached = rawCache.get(cacheKey);
  if (cached) return cached;
  const pending = loadSource().then((source) =>
    source.load(slug, language ? { languages: [language] } : undefined),
  );
  rawCache.set(cacheKey, pending);
  pending.catch(() => {
    rawCache.delete(cacheKey);
  });
  return pending;
};

export const prefetchTopic = (slug: string): void => {
  let language: TopicLanguage | undefined;
  try {
    const manifest = manifestOf(slug);
    language = manifest ? effectiveLanguage(manifest, resolveContentLanguage()) : undefined;
  } catch {
    language = undefined;
  }
  void loadRawBundle(slug, language).catch(() => undefined);
};

export const loadTopic = async (slug: string, language: TopicLanguage): Promise<TopicBundle> => {
  const manifest = manifestOf(slug);
  if (!manifest) {
    return loadRawBundle(slug);
  }
  const lang = effectiveLanguage(manifest, language);
  const cacheKey = `${slug}::${lang}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;
  const raw = await loadRawBundle(slug, lang);
  const filtered = filterBundleByLanguage(raw, lang);
  cache.set(cacheKey, filtered);
  return filtered;
};

const slugFromManifestPath = (path: string): string | undefined =>
  /^\/topics\/([^/]+)\/manifest\.json$/.exec(path)?.[1];

let allManifestsCache: TopicManifest[] | undefined;

export const getAllManifests = (): TopicManifest[] => {
  if (allManifestsCache) {
    return allManifestsCache;
  }
  allManifestsCache = Object.keys(manifests)
    .map((path) => slugFromManifestPath(path))
    .filter((slug): slug is string => slug !== undefined)
    .map((slug) => manifestOf(slug))
    .filter((manifest): manifest is TopicManifest => manifest !== undefined)
    .sort((a, b) => a.title.localeCompare(b.title));
  return allManifestsCache;
};

let hiddenSlugsPromise: Promise<Set<string>> | undefined;
let hiddenSlugsCache: Set<string> | undefined;

export const loadHiddenSlugs = async (): Promise<Set<string>> => {
  if (!hiddenSlugsPromise) {
    hiddenSlugsPromise = listHiddenTopics()
      .then((items) => {
        hiddenSlugsCache = new Set(items.map((item) => item.slug));
        return hiddenSlugsCache;
      })
      .catch(() => {
        hiddenSlugsCache = new Set<string>();
        return hiddenSlugsCache;
      });
  }
  return hiddenSlugsPromise;
};

export const invalidateHiddenTopicsCache = (): void => {
  hiddenSlugsPromise = undefined;
  hiddenSlugsCache = undefined;
};

export const listManifests = async (): Promise<TopicManifest[]> => {
  const all = getAllManifests();
  void loadHiddenSlugs();
  const hidden = hiddenSlugsCache;
  return hidden && hidden.size > 0 ? all.filter((manifest) => !hidden.has(manifest.slug)) : all;
};

export const listAllManifestsIgnoringHidden = async (): Promise<TopicManifest[]> =>
  getAllManifests();
