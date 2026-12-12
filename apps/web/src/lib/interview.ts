import { lazy, type ComponentType } from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { useMDXComponents } from '@mdx-js/react';
import {
  interviewAsset,
  interviewAssetKey,
  loadInterviewCatalog,
  type InterviewCatalog,
} from './interview-assets';

import {
  ExerciseFile,
  parseInterviewExercisesIndex,
  parseInterviewIndex,
  type Exercise,
  type InterviewCategory,
  type InterviewDirection,
  type InterviewExerciseMeta,
  type InterviewQuestionMeta,
  type InterviewRelatedTopic,
  type InterviewStage,
} from '@dotlearn/contracts';

import categoryData from './interview-categories.data.json';
import { resolveInterviewDirection } from './interview-directions';

const indexModules = import.meta.glob<{ default: unknown }>('../../../../interview/index.json', {
  eager: true,
});

const rawIndex = Object.values(indexModules)[0]?.default ?? [];

let interviewIndexCache: InterviewQuestionMeta[] | undefined;

export const getInterviewIndex = (): InterviewQuestionMeta[] => {
  if (!interviewIndexCache) {
    interviewIndexCache = parseInterviewIndex(rawIndex);
  }
  return interviewIndexCache;
};

let interviewByIdCache: Map<number, InterviewQuestionMeta> | undefined;

const getInterviewByIdMap = (): Map<number, InterviewQuestionMeta> => {
  if (!interviewByIdCache) {
    const map = new Map<number, InterviewQuestionMeta>();
    for (const question of getInterviewIndex()) {
      map.set(question.id, question);
    }
    interviewByIdCache = map;
  }
  return interviewByIdCache;
};

export interface CategoryInfo {
  slug: InterviewCategory;
  label: string;
  count: number;
}

export interface StageInfo {
  slug: InterviewStage;
  label: string;
  count: number;
}

export interface DirectionScoped {
  category: InterviewCategory;
  direction?: InterviewDirection | undefined;
}

export const directionOf = (item: DirectionScoped): InterviewDirection | undefined =>
  item.direction ?? resolveInterviewDirection(item.category);

export const filterByDirection = <T extends DirectionScoped>(
  items: readonly T[],
  directionId: InterviewDirection | 'all',
): T[] =>
  directionId === 'all' ? [...items] : items.filter((item) => directionOf(item) === directionId);

const buildFacets = <T extends string>(
  questions: readonly InterviewQuestionMeta[],
  pick: (q: InterviewQuestionMeta) => { slug: T; label: string },
): { slug: T; label: string; count: number }[] => {
  const map = new Map<T, { slug: T; label: string; count: number }>();
  for (const question of questions) {
    const { slug, label } = pick(question);
    const existing = map.get(slug);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(slug, { slug, label, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => a.label.localeCompare(b.label, 'ru'));
};

let interviewCategoriesCache: CategoryInfo[] | undefined;

export const getInterviewCategories = (direction?: InterviewDirection): CategoryInfo[] => {
  if (direction) {
    return buildFacets(filterByDirection(getInterviewIndex(), direction), (q) => ({
      slug: q.category,
      label: q.categoryLabel,
    }));
  }
  if (!interviewCategoriesCache) {
    interviewCategoriesCache = buildFacets(getInterviewIndex(), (q) => ({
      slug: q.category,
      label: q.categoryLabel,
    }));
  }
  return interviewCategoriesCache;
};

const STAGE_ORDER: InterviewStage[] = ['hr', 'tech', 'system-design'];

export const getInterviewStages = (direction?: InterviewDirection): StageInfo[] => {
  const questions = direction
    ? filterByDirection(getInterviewIndex(), direction)
    : getInterviewIndex();
  return buildFacets(questions, (q) => ({
    slug: q.stage,
    label: q.stageLabel,
  })).sort((a, b) => STAGE_ORDER.indexOf(a.slug) - STAGE_ORDER.indexOf(b.slug));
};

export const getInterviewQuestion = (id: number): InterviewQuestionMeta | undefined =>
  getInterviewByIdMap().get(id);

export const interviewTitleOf = (id: number): string | undefined =>
  getInterviewByIdMap().get(id)?.title;

const STOP_WORDS = new Set([
  'и',
  'в',
  'во',
  'не',
  'на',
  'с',
  'со',
  'по',
  'из',
  'за',
  'к',
  'о',
  'об',
  'от',
  'для',
  'что',
  'как',
  'это',
  'или',
  'the',
  'a',
  'an',
  'of',
  'to',
  'in',
  'is',
  'and',
  'for',
]);

const titleKeywords = (title: string): Set<string> => {
  const words = title
    .toLowerCase()
    .replace(/[«»"'`?.,:;!()]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
  return new Set(words);
};

export const relatedInterviewQuestions = (
  question: InterviewQuestionMeta,
  limit = 6,
): InterviewQuestionMeta[] => {
  const keywords = titleKeywords(question.title);
  const candidates = getInterviewIndex().filter(
    (other) => other.category === question.category && other.id !== question.id,
  );
  const scored = candidates.map((other) => {
    const otherKeywords = titleKeywords(other.title);
    let overlap = 0;
    for (const word of otherKeywords) {
      if (keywords.has(word)) overlap += 1;
    }
    const stageBonus = other.stage === question.stage ? 1 : 0;
    return { other, score: overlap * 2 + stageBonus };
  });
  scored.sort((a, b) => b.score - a.score || a.other.id - b.other.id);
  return scored.slice(0, limit).map((entry) => entry.other);
};

const categoryTopicSlugs: Record<string, string[]> = categoryData.categoryTopicSlugs;

export const relatedTopicsForQuestion = (
  question: InterviewQuestionMeta,
): InterviewRelatedTopic[] => {
  if (question.relatedTopics && question.relatedTopics.length > 0) {
    return question.relatedTopics;
  }
  const slugs = categoryTopicSlugs[question.category] ?? [];
  return slugs.map((slug) => ({ slug }));
};

export const topicSlugsForCategory = (category: InterviewCategory): string[] =>
  categoryTopicSlugs[category] ?? [];

interface MdxModule {
  default: ComponentType<Record<string, unknown>>;
}

type ContentFactory = (
  runtime: typeof jsxRuntime & { useMDXComponents: typeof useMDXComponents },
) => Promise<MdxModule>;
const componentCache = new Map<string, ComponentType<Record<string, unknown>>>();

export const getInterviewComponentForLocale = (
  question: InterviewQuestionMeta,
  locale: string,
): ComponentType<Record<string, unknown>> => {
  const key = locale + ':' + question.id;
  let Component = componentCache.get(key);
  if (!Component) {
    Component = lazy(async () => {
      const file = await interviewAssetKey(question.id, locale, 'article');
      if (!file) throw new Error('Missing interview question ' + question.id);
      const factory = await interviewAsset<ContentFactory>(file);
      return factory({ ...jsxRuntime, useMDXComponents });
    });
    componentCache.set(key, Component);
  }
  return Component;
};

export const localizedInterviewTitle = (
  question: InterviewQuestionMeta,
  locale: string,
  catalog?: InterviewCatalog,
): string =>
  catalog?.[question.id]?.title ??
  (locale !== 'ru' && question.titleEn ? question.titleEn : question.title);

export const localizedInterviewTitleOf = async (id: number, locale: string) => {
  const question = getInterviewQuestion(id);
  if (!question) return undefined;
  return localizedInterviewTitle(question, locale, await loadInterviewCatalog(locale));
};

export const localizedInterviewMeta = (
  question: InterviewQuestionMeta,
  catalog?: InterviewCatalog,
): InterviewQuestionMeta => {
  const entry = catalog?.[question.id];
  if (!entry?.title) return question;
  return {
    ...question,
    categoryLabel: entry.category ?? question.categoryLabel,
    stageLabel: entry.stage ?? question.stageLabel,
  };
};

const exerciseIndexModules = import.meta.glob<{ default: unknown }>(
  '../../../../interview/exercises-index.json',
  { eager: true },
);

const rawExerciseIndex = Object.values(exerciseIndexModules)[0]?.default ?? [];

let interviewExercisesCache: InterviewExerciseMeta[] | undefined;

export const getInterviewExercisesIndex = (): InterviewExerciseMeta[] => {
  if (!interviewExercisesCache) {
    interviewExercisesCache = parseInterviewExercisesIndex(rawExerciseIndex);
  }
  return interviewExercisesCache;
};

const exerciseFileCache = new Map<string, Promise<Exercise[]>>();

const loadExerciseFile = async (qid: number, locale: string): Promise<Exercise[]> => {
  const file = await interviewAssetKey(qid, locale, 'exercises');
  if (!file) return [];
  const cached = exerciseFileCache.get(file);
  if (cached) return cached;
  const pending = interviewAsset<unknown>(file)
    .then((data) => ExerciseFile.parse(data).exercises)
    .catch(() => {
      exerciseFileCache.delete(file);
      return [];
    });
  exerciseFileCache.set(file, pending);
  return pending;
};

export const loadQuestionExercises = (
  question: InterviewQuestionMeta,
  locale = 'ru',
): Promise<Exercise[]> =>
  question.exerciseCount > 0
    ? loadExerciseFile(question.id, locale).catch(() => [])
    : Promise.resolve([]);

export const loadExerciseById = async (
  meta: InterviewExerciseMeta,
  locale = 'ru',
): Promise<Exercise | undefined> => {
  const list = await loadExerciseFile(meta.qid, locale).catch(() => []);
  return list.find((exercise) => exercise.id === meta.exerciseId);
};

let interviewExerciseTypesCache: string[] | undefined;

export const getInterviewExerciseTypes = (): string[] => {
  if (!interviewExerciseTypesCache) {
    interviewExerciseTypesCache = [
      ...new Set(getInterviewExercisesIndex().map((meta) => meta.type)),
    ].sort();
  }
  return interviewExerciseTypesCache;
};

let interviewDifficultiesCache: number[] | undefined;

export const getInterviewDifficulties = (): number[] => {
  if (!interviewDifficultiesCache) {
    interviewDifficultiesCache = [
      ...new Set(getInterviewExercisesIndex().map((meta) => meta.difficulty)),
    ].sort((a, b) => a - b);
  }
  return interviewDifficultiesCache;
};
