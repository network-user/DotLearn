import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import type {
  InterviewCategory,
  InterviewDirection,
  InterviewQuestionMeta,
  InterviewStage,
} from '@dotlearn/contracts';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { CheckCircle2, GraduationCap, Search, Shuffle, Wand2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { InterviewSearch } from '@/router';
import { Badge } from '@/components/ui/Badge';
import { cx } from '@/components/ui/cx';
import { Surface } from '@/components/ui/Surface';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { categoryOfSlug } from '@/lib/catalog-categories';
import { useForcedContentLanguage } from '@/lib/forced-language';
import { getInterfaceLanguage } from '@/lib/i18n';
import { useInterviewCatalog } from '@/lib/interview-assets';
import {
  filterByDirection,
  getInterviewCategories,
  getInterviewIndex,
  getInterviewStages,
  localizedInterviewTitle,
  localizedInterviewMeta,
  topicSlugsForCategory,
} from '@/lib/interview';
import {
  directionLabel,
  getInterviewDirections,
  isInterviewDirection,
  readStoredInterviewDirection,
  writeStoredInterviewDirection,
} from '@/lib/interview-directions';
import { countReadConcepts, useReadConceptsByTopic } from '@/lib/mastery';
import { isPersonalized, usePersonalization } from '@/lib/personalization';
import { openPersonalizeWizard } from '@/lib/personalize-wizard';
import { Seo } from '@/lib/seo';
import { useVisibleManifests } from '@/lib/use-manifests';
import { useInterviewStudiedIds } from '@/lib/use-interview';

const interviewCategoryMatchesInterests = (
  category: InterviewCategory,
  interests: readonly string[],
): boolean =>
  topicSlugsForCategory(category).some((slug) => interests.includes(categoryOfSlug(slug)));

type SortKey = 'default' | 'title' | 'topic' | 'stage';
type StatusFilter = 'all' | 'studied' | 'not-studied';
type ReadinessBand = 'none' | 'low' | 'mid' | 'high';

interface CategoryReadiness {
  slug: string;
  label: string;
  read: number;
  total: number;
  ratio: number;
  band: ReadinessBand;
}

const bandBarClass: Record<ReadinessBand, string> = {
  none: 'bg-fg/15',
  low: 'bg-err/60',
  mid: 'bg-amber-500/70',
  high: 'bg-ok',
};

const ReadinessPanel = ({
  readiness,
  onPick,
}: {
  readiness: CategoryReadiness[];
  onPick: (slug: string) => void;
}) => {
  const { t } = useTranslation('interview');
  const studied = readiness.filter((entry) => entry.read > 0);
  if (studied.length === 0) return null;
  const sorted = [...readiness].sort((a, b) => b.ratio - a.ratio);
  return (
    <Surface variant="chrome" className="p-3 sm:p-4">
      <h2 className="eyebrow text-fg-subtle mb-3">
        {t('readiness.heading', { defaultValue: 'Готовность по темам' })}
      </h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {sorted.map((entry) => (
          <button
            key={entry.slug}
            type="button"
            onClick={() => onPick(entry.slug)}
            className="flex items-center gap-3 rounded-lg border border-border-base px-3 min-h-[var(--tap)] sm:min-h-0 sm:py-2 text-left transition-colors hover:bg-fg/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <span className="flex-1 truncate text-[13px] font-medium text-fg">{entry.label}</span>
            <span className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-fg/10">
              <span
                className={`block h-full rounded-full ${bandBarClass[entry.band]}`}
                style={{ width: `${Math.round(entry.ratio * 100)}%` }}
              />
            </span>
            <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-fg-subtle">
              {Math.round(entry.ratio * 100)}%
            </span>
          </button>
        ))}
      </div>
    </Surface>
  );
};

const STAGE_ORDER: InterviewStage[] = ['hr', 'tech', 'system-design'];

const stageTone: Record<InterviewStage, 'accent' | 'info' | 'success'> = {
  tech: 'accent',
  'system-design': 'info',
  hr: 'success',
};

const normalize = (value: string): string => value.toLowerCase().trim();

export const InterviewListPage = () => {
  const { t } = useTranslation('interview');
  const { t: tSeo } = useTranslation('seo');
  const studiedIds = useInterviewStudiedIds();
  const search = useSearch({ strict: false }) as InterviewSearch;
  const navigate = useNavigate();
  const forcedLanguage = useForcedContentLanguage();
  const basePath = forcedLanguage === 'en' ? '/en/interview' : '/interview';
  const questionBase = forcedLanguage === 'en' ? '/en/interview/$id' : '/interview/$id';

  const query = search.q ?? '';
  const category = search.topic ?? 'all';
  const stage = search.stage ?? 'all';
  const status: StatusFilter = search.status ?? 'all';
  const sort: SortKey = search.sort ?? 'default';
  const forMe = search.forMe === true;
  const activeDirection: InterviewDirection =
    search.direction && search.direction !== 'all' && isInterviewDirection(search.direction)
      ? search.direction
      : (readStoredInterviewDirection() ?? 'python');
  const profile = usePersonalization();
  const profileReady = isPersonalized(profile);

  // Keep the search box responsive locally and only push the debounced value to the URL,
  // so a keystroke no longer drives a router navigation + re-filter of every question.
  const [queryInput, setQueryInput] = useState(query);
  const debouncedQuery = useDebouncedValue(queryInput, 220);

  const patch = (next: Partial<InterviewSearch>, options?: { replace?: boolean }): void => {
    void navigate({
      to: basePath,
      search: (prev): InterviewSearch => ({ ...(prev as InterviewSearch), ...next }),
      ...(options?.replace ? { replace: true } : {}),
    });
  };

  useEffect(() => {
    if ((debouncedQuery || undefined) !== (query || undefined)) {
      patch({ q: debouncedQuery || undefined }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery]);

  useEffect(() => {
    setQueryInput(query);
  }, [query]);

  useEffect(() => {
    if (search.direction !== activeDirection) {
      patch({ direction: activeDirection }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setDirection = (value: InterviewDirection): void => {
    writeStoredInterviewDirection(value);
    const categories = getInterviewCategories(value);
    const topicValid = category === 'all' || categories.some((item) => item.slug === category);
    patch({
      direction: value,
      topic: topicValid ? search.topic : undefined,
    });
  };

  const setCategory = (value: string): void =>
    patch({ topic: value === 'all' ? undefined : value });
  const setStage = (value: string): void => patch({ stage: value === 'all' ? undefined : value });
  const setStatus = (value: StatusFilter): void =>
    patch({ status: value === 'all' ? undefined : value });
  const setSort = (value: SortKey): void =>
    patch({ sort: value === 'default' ? undefined : value });
  const toggleForMe = (): void => {
    if (!profileReady) {
      openPersonalizeWizard();
      return;
    }
    patch({ forMe: forMe ? undefined : true });
  };

  const locale = forcedLanguage ?? getInterfaceLanguage();
  const catalog = useInterviewCatalog(locale);
  const titleOf = (question: InterviewQuestionMeta): string =>
    localizedInterviewTitle(question, locale, catalog);

  const directionIndex = useMemo(
    () => filterByDirection(getInterviewIndex(), activeDirection),
    [activeDirection],
  );
  const directionCategories = useMemo(
    () => getInterviewCategories(activeDirection),
    [activeDirection],
  );
  const directionStages = useMemo(() => getInterviewStages(activeDirection), [activeDirection]);

  const visible = useMemo(() => {
    const title = (question: InterviewQuestionMeta): string =>
      localizedInterviewTitle(question, locale, catalog);
    const needle = normalize(query);
    const filtered = directionIndex.filter((question) => {
      if (category !== 'all' && question.category !== category) return false;
      if (stage !== 'all' && question.stage !== stage) return false;
      if (status === 'studied' && !studiedIds.has(question.id)) return false;
      if (status === 'not-studied' && studiedIds.has(question.id)) return false;
      if (needle && !normalize(title(question)).includes(needle)) return false;
      if (
        forMe &&
        profile.interests.length > 0 &&
        !interviewCategoryMatchesInterests(question.category, profile.interests)
      )
        return false;
      return true;
    });

    const byTitle = (a: InterviewQuestionMeta, b: InterviewQuestionMeta): number =>
      title(a).localeCompare(title(b), locale);

    const sorted = filtered.map((q) => localizedInterviewMeta(q, catalog));
    if (sort === 'title') {
      sorted.sort(byTitle);
    } else if (sort === 'topic') {
      sorted.sort((a, b) => a.categoryLabel.localeCompare(b.categoryLabel, 'ru') || byTitle(a, b));
    } else if (sort === 'stage') {
      sorted.sort(
        (a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) || byTitle(a, b),
      );
    } else {
      sorted.sort((a, b) => a.id - b.id);
    }
    return sorted;
  }, [
    query,
    category,
    stage,
    status,
    sort,
    studiedIds,
    locale,
    catalog,
    forMe,
    profile,
    directionIndex,
  ]);

  const studiedCount = useMemo(
    () => directionIndex.filter((question) => studiedIds.has(question.id)).length,
    [directionIndex, studiedIds],
  );

  const manifests = useVisibleManifests();
  const readByTopic = useReadConceptsByTopic();

  const readiness = useMemo<CategoryReadiness[]>(() => {
    const manifestBySlug = new Map(manifests.map((manifest) => [manifest.slug, manifest]));
    return directionCategories.map((info) => {
      let read = 0;
      let total = 0;
      for (const slug of topicSlugsForCategory(info.slug)) {
        const manifest = manifestBySlug.get(slug);
        if (!manifest) continue;
        total += manifest.concepts.length;
        read += countReadConcepts(manifest.concepts, readByTopic.get(slug));
      }
      const ratio = total === 0 ? 0 : read / total;
      const band: ReadinessBand =
        total === 0 ? 'none' : ratio >= 0.66 ? 'high' : ratio >= 0.33 ? 'mid' : 'low';
      return { slug: info.slug, label: info.label, read, total, ratio, band };
    });
  }, [manifests, readByTopic, directionCategories]);

  const goRandom = (): void => {
    const pool = visible.length > 0 ? visible : directionIndex;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      void navigate({ to: questionBase, params: { id: String(pick.id) } });
    }
  };

  return (
    <div className="space-y-6">
      <Seo
        lang={forcedLanguage ?? 'ru'}
        title={t('title')}
        description={tSeo('interviewDescription')}
        canonicalPath={basePath}
        alternates={{ ru: '/interview', en: '/en/interview' }}
      />
      <header className="border-y border-border-base py-6 sm:py-8">
        <div className="eyebrow eyebrow-accent mb-3">{t('eyebrow')}</div>
        <h1 className="font-display font-medium text-[clamp(30px,5vw,48px)] leading-[1.1] tracking-tightish text-balance">
          {t('title')}
        </h1>
        <p className="mt-3 max-w-prose text-fg-muted leading-relaxed">{t('subtitle')}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 eyebrow text-fg-subtle">
          <span>{t('totalQuestions', { count: directionIndex.length })}</span>
          <span aria-hidden>·</span>
          <span>{t('categoriesCount', { count: directionCategories.length })}</span>
          {studiedCount > 0 && (
            <>
              <span aria-hidden>·</span>
              <span className="inline-flex items-center gap-1 text-ok">
                <CheckCircle2 size={12} />
                {t('studiedCount', { count: studiedCount })}
              </span>
            </>
          )}
        </div>
        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={goRandom}
            className="inline-flex items-center gap-2 rounded-full border border-border-base px-4 min-h-[var(--tap)] sm:min-h-0 sm:py-2 text-[13px] font-medium text-fg-muted transition-colors hover:text-fg hover:bg-fg/[0.04] w-full sm:w-auto justify-center"
          >
            <Shuffle size={15} />
            {t('random')}
          </button>
          <Link
            to="/interview/exam"
            search={{ direction: activeDirection }}
            className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/[0.06] px-4 min-h-[var(--tap)] sm:min-h-0 sm:py-2 text-[13px] font-medium text-accent transition-colors hover:bg-accent/10 w-full sm:w-auto justify-center"
          >
            <GraduationCap size={15} />
            {t('examLink')}
          </Link>
        </div>
      </header>

      <Surface variant="chrome" className="p-3 sm:p-4">
        <div className="eyebrow text-fg-subtle mb-2">{t('filterDirection')}</div>
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x snap-mandatory">
          {getInterviewDirections().map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setDirection(entry.id)}
              aria-pressed={activeDirection === entry.id}
              className={cx(
                'shrink-0 snap-start rounded-full border px-4 min-h-[var(--tap)] sm:min-h-0 sm:py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50',
                activeDirection === entry.id
                  ? 'border-accent/70 bg-accent/[0.16] text-accent'
                  : 'border-border-base text-fg-muted hover:text-fg hover:bg-fg/[0.04]',
              )}
            >
              {directionLabel(entry.id, locale)}
            </button>
          ))}
        </div>
      </Surface>

      <ReadinessPanel readiness={readiness} onPick={setCategory} />

      <Surface variant="chrome" className="p-3 sm:p-4">
        <div className="space-y-3">
          <label className="relative block">
            <Search
              size={16}
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-subtle"
            />
            <input
              type="search"
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
              className="form-input pl-10"
            />
          </label>
          <button
            type="button"
            onClick={toggleForMe}
            aria-pressed={forMe}
            title={profileReady ? undefined : t('forMe.needsSetup')}
            aria-label={profileReady ? t('forMe.aria') : t('forMe.needsSetup')}
            className={cx(
              'inline-flex items-center justify-center gap-1.5 rounded-full border px-4 min-h-[var(--tap)] sm:min-h-0 sm:py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/55 w-full sm:w-auto',
              forMe
                ? 'border-accent/70 bg-accent/[0.16] text-accent'
                : 'border-border-base text-fg-muted hover:text-fg hover:bg-fg/[0.04]',
            )}
          >
            <Wand2 size={14} />
            {t('forMe.toggle')}
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <Field label={t('filterTopic')}>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="form-input"
              >
                <option value="all">{t('allTopics')}</option>
                {directionCategories.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.label} ({item.count})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('filterStage')}>
              <select
                value={stage}
                onChange={(event) => setStage(event.target.value)}
                className="form-input"
              >
                <option value="all">{t('allStages')}</option>
                {directionStages.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.label} ({item.count})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('filterStatus')}>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as StatusFilter)}
                className="form-input"
              >
                <option value="all">{t('statusAll')}</option>
                <option value="studied">{t('statusStudied')}</option>
                <option value="not-studied">{t('statusNotStudied')}</option>
              </select>
            </Field>
            <Field label={t('sortLabel')}>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="form-input"
              >
                <option value="default">{t('sortDefault')}</option>
                <option value="title">{t('sortTitle')}</option>
                <option value="topic">{t('sortTopic')}</option>
                <option value="stage">{t('sortStage')}</option>
              </select>
            </Field>
          </div>
        </div>
      </Surface>

      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow text-fg-subtle">{t('shownCount', { count: visible.length })}</span>
      </div>

      {visible.length === 0 ? (
        <Surface variant="inset">
          <p className="px-4 py-10 text-center text-sm text-fg-subtle italic">{t('empty')}</p>
        </Surface>
      ) : (
        <VirtualQuestionList
          questions={visible}
          studiedIds={studiedIds}
          titleOf={titleOf}
          questionTo={questionBase}
        />
      )}
    </div>
  );
};

const VirtualQuestionList = ({
  questions,
  studiedIds,
  titleOf,
  questionTo,
}: {
  questions: InterviewQuestionMeta[];
  studiedIds: Set<number>;
  titleOf: (question: InterviewQuestionMeta) => string;
  questionTo: '/interview/$id' | '/en/interview/$id';
}) => {
  const listRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);

  useLayoutEffect(() => {
    offsetRef.current = listRef.current?.offsetTop ?? 0;
  });

  const virtualizer = useWindowVirtualizer({
    count: questions.length,
    estimateSize: () => 116,
    overscan: 8,
    gap: 10,
    scrollMargin: offsetRef.current,
  });

  return (
    <div ref={listRef} className="relative" style={{ height: virtualizer.getTotalSize() }}>
      {virtualizer.getVirtualItems().map((item) => {
        const question = questions[item.index];
        if (!question) return null;
        return (
          <div
            key={question.id}
            data-index={item.index}
            ref={virtualizer.measureElement}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              transform: `translateY(${item.start - virtualizer.options.scrollMargin}px)`,
            }}
          >
            <QuestionCard
              question={question}
              title={titleOf(question)}
              studied={studiedIds.has(question.id)}
              questionTo={questionTo}
            />
          </div>
        );
      })}
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="eyebrow text-[10px] text-fg-subtle mb-1 block">{label}</span>
    {children}
  </label>
);

const QuestionCard = memo(function QuestionCard({
  question,
  title,
  studied,
  questionTo,
}: {
  question: InterviewQuestionMeta;
  title: string;
  studied: boolean;
  questionTo: '/interview/$id' | '/en/interview/$id';
}) {
  return (
    <Link to={questionTo} params={{ id: String(question.id) }} className="block">
      <Surface interactive className={cx('p-4 sm:p-5', studied && 'border-l-2 border-l-ok')}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-2.5">
            <h2 className="font-display text-[17px] sm:text-[18px] leading-snug tracking-snug text-fg text-balance">
              {title}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="neutral">{question.categoryLabel}</Badge>
              <Badge tone={stageTone[question.stage]} variant="outline">
                {question.stageLabel}
              </Badge>
            </div>
          </div>
          {studied && <CheckCircle2 size={18} className="shrink-0 text-ok" aria-label="studied" />}
        </div>
      </Surface>
    </Link>
  );
});
