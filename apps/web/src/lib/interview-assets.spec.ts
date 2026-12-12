import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { ExerciseFile } from '@dotlearn/contracts';
import { describe, expect, it } from 'vitest';

import { interviewAsset, loadInterviewCatalog } from './interview-assets';

const base = resolve(__dirname, '../../../../interview');
const locales = readdirSync(resolve(__dirname, '../locales'))
  .filter((name) => name.endsWith('.json'))
  .map((name) => name.slice(0, -5));

const read = (file: string): string => readFileSync(resolve(base, file), 'utf8');
const exercises = (language: string) => {
  const name = 'python-core/1340.exercises' + (language === 'ru' ? '' : '.' + language) + '.json';
  return ExerciseFile.parse(JSON.parse(read(name))).exercises;
};

describe('localized interview packets', () => {
  it.each(locales)('preserves executable content, variants and progress IDs in %s', (lang) => {
    const [quiz, prediction] = exercises(lang);
    expect(quiz?.id).toBe('iv-1340-1');
    expect(prediction?.id).toBe('iv-1340-2');
    if (quiz?.type !== 'theory-quiz' || prediction?.type !== 'predict-output') {
      throw new Error('Unexpected interview exercise type');
    }
    expect(quiz.correct).toEqual(['b']);
    expect(quiz.variants?.map((q) => q.correct)).toEqual([['a'], ['b']]);
    expect(prediction.expected).toEqual({ kind: 'stdout', value: 'True False True' });
    expect(prediction.snippet).toBe(
      'a = [1, 2, 3]\nb = a\nc = [1, 2, 3]\nprint(a is b, a is c, a == c)',
    );
    for (const stem of ['python-core/1340', 'aqa-javascript/3461']) {
      const article = read(stem + '.' + lang + '.mdx');
      expect(article).toContain('lang: ' + lang);
      expect(article).toContain('\n# ');
      if (lang !== 'ru') expect(article).not.toEqual(read(stem + '.ru.mdx'));
      if (lang !== 'ru' && lang !== 'en') {
        expect(article).not.toEqual(read(stem + '.en.mdx'));
        if (stem === 'python-core/1340') expect(article).toContain('<PyDemo');
      }
    }
  });

  it('rejects unknown catalogs and arbitrary asset paths before importing', async () => {
    expect(await loadInterviewCatalog('constructor')).toEqual({});
    expect(await loadInterviewCatalog('../ru')).toEqual({});
    await expect(interviewAsset('../unexpected.js')).rejects.toThrow('Bad interview asset');
  });
});
