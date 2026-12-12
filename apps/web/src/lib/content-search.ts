import type { SearchEntry } from 'virtual:search-index';

export type { SearchEntry };

export type SearchLanguage = import('@dotlearn/contracts').TopicLanguage;

export const MIN_SEARCH_QUERY_LENGTH = 2;
export const SNIPPET_RADIUS = 60;

const indexes = {
  ru: () => import('virtual:search-index/ru'),
  en: () => import('virtual:search-index/en'),
  es: () => import('virtual:search-index/es'),
  pt: () => import('virtual:search-index/pt'),
  fr: () => import('virtual:search-index/fr'),
  de: () => import('virtual:search-index/de'),
  ar: () => import('virtual:search-index/ar'),
  hi: () => import('virtual:search-index/hi'),
  'zh-Hans': () => import('virtual:search-index/zh-Hans'),
  ja: () => import('virtual:search-index/ja'),
  ko: () => import('virtual:search-index/ko'),
  tr: () => import('virtual:search-index/tr'),
} satisfies Record<SearchLanguage, () => Promise<{ default: string }>>;

const searchEntriesCache = new Map<SearchLanguage, Promise<SearchEntry[]>>();

export const loadSearchEntries = async (language: SearchLanguage): Promise<SearchEntry[]> => {
  const cached = searchEntriesCache.get(language);
  if (cached) return cached;

  const promise = (async () => {
    const [module, fallback] = await Promise.all([
      indexes[language](),
      language === 'ru' || language === 'en' ? [] : loadSearchEntries('en'),
    ]);
    const entries = JSON.parse(module.default) as SearchEntry[];
    if (fallback.length === 0) return entries;
    const nativeSlugs = new Set(entries.map((entry) => entry.slug));
    return entries.concat(fallback.filter((entry) => !nativeSlugs.has(entry.slug)));
  })();

  searchEntriesCache.set(language, promise);
  promise.catch(() => {
    searchEntriesCache.delete(language);
  });
  return promise;
};

export interface SearchSnippet {
  before: string;
  hit: string;
  after: string;
}

export const buildSnippet = (text: string, query: string, matchIndex: number): SearchSnippet => {
  const start = Math.max(0, matchIndex - SNIPPET_RADIUS);
  const end = Math.min(text.length, matchIndex + query.length + SNIPPET_RADIUS);
  const leadingEllipsis = start > 0 ? '…' : '';
  const trailingEllipsis = end < text.length ? '…' : '';
  return {
    before: `${leadingEllipsis}${text.slice(start, matchIndex)}`,
    hit: text.slice(matchIndex, matchIndex + query.length),
    after: `${text.slice(matchIndex + query.length, end)}${trailingEllipsis}`,
  };
};

export interface ContentMatch extends SearchSnippet {
  key: string;
  slug: string;
  conceptId: string;
  conceptTitle: string;
  topicTitle: string;
}

export const searchContentEntries = (
  entries: readonly SearchEntry[],
  query: string,
  limit: number,
): ContentMatch[] => {
  const q = query.trim().toLowerCase();
  if (q.length < MIN_SEARCH_QUERY_LENGTH) return [];

  type Ranked = ContentMatch & { titleHit: boolean; matchIndex: number };
  const ranked: Ranked[] = [];
  const seen = new Set<string>();

  for (const entry of entries) {
    const titleIndex = entry.conceptTitle.toLowerCase().indexOf(q);
    const bodyIndex = entry.text.toLowerCase().indexOf(q);
    if (titleIndex < 0 && bodyIndex < 0) continue;

    const dedupeKey = `${entry.slug}:${entry.conceptId}:${entry.type}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const matchIndex = bodyIndex >= 0 ? bodyIndex : 0;
    const snippet =
      bodyIndex >= 0
        ? buildSnippet(entry.text, q, bodyIndex)
        : {
            before: '',
            hit: '',
            after:
              entry.text.slice(0, SNIPPET_RADIUS * 2) +
              (entry.text.length > SNIPPET_RADIUS * 2 ? '…' : ''),
          };

    ranked.push({
      key: `${entry.type}-${entry.slug}-${entry.conceptId}`,
      slug: entry.slug,
      conceptId: entry.conceptId,
      conceptTitle: entry.conceptTitle,
      topicTitle: entry.topicTitle,
      before: snippet.before,
      hit: snippet.hit,
      after: snippet.after,
      titleHit: titleIndex >= 0,
      matchIndex,
    });
  }

  ranked.sort((left, right) => {
    if (left.titleHit !== right.titleHit) return left.titleHit ? -1 : 1;
    return left.matchIndex - right.matchIndex;
  });

  return ranked.slice(0, limit);
};

export interface InterviewSearchable {
  title: string;
  categoryLabel: string;
}

export const searchInterviewEntries = <T extends InterviewSearchable>(
  items: readonly T[],
  query: string,
  limit: number,
): T[] => {
  const q = query.trim().toLowerCase();
  if (q.length < MIN_SEARCH_QUERY_LENGTH) return [];
  const out: T[] = [];
  for (const item of items) {
    if (item.title.toLowerCase().includes(q) || item.categoryLabel.toLowerCase().includes(q)) {
      out.push(item);
      if (out.length >= limit) break;
    }
  }
  return out;
};
