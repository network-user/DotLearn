import { createLazyTopicSource, type TopicSource } from '@dotlearn/lesson-engine';

import manifestRecord from 'virtual:topic-manifests';

const exerciseModules = import.meta.glob<string>('../../../../topics/*/exercises/*.yaml', {
  query: '?raw',
  import: 'default',
});

const RELATIVE_PREFIX = '../../../../';

const normalize = (path: string): string =>
  path.startsWith(RELATIVE_PREFIX) ? `/${path.slice(RELATIVE_PREFIX.length)}` : path;

const reKey = <T>(record: Record<string, T>): Record<string, T> => {
  const out: Record<string, T> = {};
  for (const [path, value] of Object.entries(record)) {
    out[normalize(path)] = value;
  }
  return out;
};

const manifests: Record<string, unknown> = manifestRecord;
const exercises = reKey(exerciseModules);

export const source: TopicSource = createLazyTopicSource({ manifests, exercises });
