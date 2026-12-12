import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(web, '../../interview');
const read = (file) => readFileSync(join(root, file), 'utf8').replace(/\r\n/g, '\n');
const questions = JSON.parse(read('index.json'));
const tasks = JSON.parse(read('exercises-index.json'));
const languages = readdirSync(join(web, 'src/locales'))
  .filter((name) => name.endsWith('.json'))
  .map((name) => name.slice(0, -5));
const totals = { questions: questions.length, exercises: tasks.length };
const zero = () => ({ words: 0, characters: 0 });
const metrics = (s) => ({
  words: s.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)?.length ?? 0,
  characters: [...s].length,
});
const add = (a, b) => {
  a.words += b.words;
  a.characters += b.characters;
};
const coverage = Object.fromEntries(
  languages.map((lang) => [lang, { questions: 0, exercises: 0, missingSourceVolume: zero() }]),
);
const volume = {
  questions: zero(),
  exercises: zero(),
  missingAllLocales: zero(),
};
const body = (s) => s.replace(/^---\n[\s\S]*?\n---\n/, '').trim();
const prose = (s) =>
  body(s)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\{\s*`[\s\S]*?`\s*\}/g, ' ')
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/[*#_>\s]+/g, ' ')
    .trim();
const fields = new Set(['prompt', 'text', 'explanation', 'hints']);
const splitExercise = (value) => {
  const phrases = [];
  const structure = JSON.parse(
    JSON.stringify(value, (key, v) => {
      if (!fields.has(key)) return v;
      const texts = Array.isArray(v) ? v : [v];
      for (const text of texts) {
        assert.ok(typeof text === 'string' && text.trim(), 'Missing exercise text: ' + key);
        phrases.push({ key, text });
      }
      return Array.isArray(v) ? v.map(() => '*') : '*';
    }),
  );
  return { structure, phrases };
};
const fences = (s) => body(s).match(/```[\s\S]*?```/g) ?? [];
const demos = (s) =>
  Array.from(body(s).matchAll(/\bcode=\{\s*`([\s\S]*?)`\s*\}/g), (m) =>
    m[1].replace(/\s+# [^\n]*/g, '').trim(),
  );
const byId = new Map(tasks.map((t) => [t.exerciseId, t]));
const duplicates = [];
for (const q of questions) {
  const base = q.path.slice(0, -7);
  const original = read(q.path);
  const english = existsSync(join(root, base + '.en.mdx')) ? read(base + '.en.mdx') : '';
  const articleVolume = metrics(prose(original));
  add(volume.questions, articleVolume);
  const source = q.exerciseCount ? JSON.parse(read(base + '.exercises.json')).exercises : [];
  assert.equal(q.exerciseCount, source.length, q.path);
  for (const item of source) assert.equal(byId.get(item.id)?.qid, q.id, item.id);
  const reference = splitExercise(source);
  const taskVolume = metrics(reference.phrases.map((p) => p.text).join('\n'));
  add(volume.exercises, taskVolume);
  const prior = new Set([prose(original), prose(english)]);
  const exerciseCopies = new Set();
  for (const lang of languages) {
    const file = base + '.' + lang + '.mdx';
    const stats = coverage[lang];
    let actual = false;
    if (existsSync(join(root, file))) {
      const mdx = read(file);
      assert.match(mdx, new RegExp('^id: ' + q.id + '\\s*$', 'm'), file);
      assert.match(mdx, new RegExp('^lang: ' + lang + '\\s*$', 'm'), file);
      const text = prose(mdx);
      actual =
        Boolean(text) &&
        (lang === 'ru' || (lang === 'en' ? text !== prose(original) : !prior.has(text)));
      if (!actual) duplicates.push(file);
      if (lang !== 'ru' && lang !== 'en') {
        prior.add(text);
        assert.deepEqual(fences(mdx), fences(original), file + ' changed fenced code');
        assert.deepEqual(demos(mdx), demos(original), file + ' changed demo code');
      }
    }
    if (actual) stats.questions++;
    else add(stats.missingSourceVolume, articleVolume);
    if (!source.length) continue;
    const path = base + '.exercises' + (lang === 'ru' ? '' : '.' + lang) + '.json';
    if (!existsSync(join(root, path))) {
      add(stats.missingSourceVolume, taskVolume);
      continue;
    }
    const localized = JSON.parse(read(path)).exercises;
    const translated = splitExercise(localized);
    assert.deepEqual(
      translated.structure,
      reference.structure,
      path + ' changed exercise IDs, code, tests or answers',
    );
    if (lang !== 'ru') {
      for (const [i, p] of translated.phrases.entries()) {
        if (p.key !== 'text' && /[А-Яа-яЁё]/.test(reference.phrases[i].text))
          assert.notEqual(p.text, reference.phrases[i].text, path + ' untranslated ' + p.key);
      }
    }
    const signature = JSON.stringify(translated.phrases);
    assert.ok(!exerciseCopies.has(signature), path + ' duplicate translation');
    exerciseCopies.add(signature);
    stats.exercises += localized.length;
  }
}
for (const stats of Object.values(coverage))
  add(volume.missingAllLocales, stats.missingSourceVolume);
const complete = Object.values(coverage).every(
  (s) => s.questions === totals.questions && s.exercises === totals.exercises,
);
console.log(JSON.stringify({ totals, volume, coverage, duplicates, complete }, null, 2));
if (process.argv.includes('--require-complete') && !complete) process.exitCode = 1;
