// From any directory: node apps/web/scripts/check-material-locales.mjs [--require-all]
// Counts authored files and records, not UI labels, browser translation, or fallback content.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as yaml } from 'yaml';
import { checkCohorts } from './material-parity.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const readJSON = (path) => JSON.parse(read(path));
const present = (path) => existsSync(join(root, path));
function files(path) {
  return readdirSync(join(root, path), { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory() ? files(path + '/' + entry.name) : [path + '/' + entry.name],
    )
    .sort();
}
const locales = ['ru', 'en', 'es', 'pt', 'fr', 'de', 'ar', 'hi', 'zh-Hans', 'ja', 'ko', 'tr'];
const categories = [
  'topicMetadata',
  'conceptTitles',
  'theoryMDX',
  'topicExerciseFiles',
  'topicExercises',
  'explanations',
  'flashcardFiles',
  'flashcards',
  'interviewMDX',
  'interviewTitles',
  'interviewExerciseFiles',
  'interviewExercises',
  'interviewExplanations',
  'interviewCards',
  'glossary',
  'trackDescriptions',
  'onecGuideSteps',
];
const counts = Object.fromEntries(
  locales.map((lang) => [lang, Object.fromEntries(categories.map((name) => [name, 0]))]),
);
const inc = (lang, category, n = 1) => {
  assert(Object.hasOwn(counts, lang) && categories.includes(category), lang + ' / ' + category);
  counts[lang][category] += n;
};
const title = (row, lang) =>
  lang === 'ru' ? row.title : lang === 'en' ? row.titleEn : row.titles?.[lang];
const topicFiles = files('topics');
const manifests = topicFiles.filter((p) => p.endsWith('/manifest.json')).map(readJSON);
const approvedDigests = checkCohorts(manifests, readJSON('apps/web/scripts/material-cohorts.json'));
const nativelyAvailable = {};
const registered = new Set();
for (const m of manifests) {
  nativelyAvailable[m.slug] = m.availableLanguages;
  for (const lang of m.availableLanguages) {
    if (title(m, lang) && m.descriptions?.[lang]) inc(lang, 'topicMetadata');
    inc(lang, 'conceptTitles', m.concepts.filter((c) => title(c, lang)).length);
  }
  for (const c of m.concepts) {
    for (const f of [...c.theoryFiles, ...c.exerciseFiles]) {
      const file = 'topics/' + m.slug + '/' + f;
      assert(present(file), 'Missing file ' + file);
      registered.add(file);
    }
  }
}
const ruChars = { theoryMDX: 0, interviewMDX: 0 };
const uncoveredFiles = [];
for (const path of topicFiles) {
  const match = path.match(
    /^topics\/([^/]+)\/(exercises|theory|flashcards)\/[^/]+\.([a-zA-Z-]+)\.(mdx|yaml)$/,
  );
  if (!match) {
    if (/\.(mdx|yaml)$/.test(path)) uncoveredFiles.push(path);
    continue;
  }
  const [, slug, kind, lang] = match;
  if (
    kind !== 'flashcards' &&
    (!registered.has(path) || !nativelyAvailable[slug]?.includes(lang))
  ) {
    uncoveredFiles.push(path);
    continue;
  }
  const source = read(path);
  if (kind === 'theory') {
    if (source.trim()) inc(lang, 'theoryMDX');
    if (lang === 'ru') ruChars.theoryMDX += source.length;
  } else if (kind === 'exercises') {
    const { exercises } = yaml(source);
    inc(lang, 'topicExerciseFiles');
    inc(lang, 'topicExercises', exercises.filter((e) => e.prompt?.trim()).length);
    inc(lang, 'explanations', exercises.filter((e) => e.explanation?.trim()).length);
  } else {
    inc(lang, 'flashcardFiles');
    inc(
      lang,
      'flashcards',
      yaml(source).cards.filter((c) => c.front?.trim() && c.back?.trim()).length,
    );
  }
}
const interview = readJSON('interview/index.json');
const questions = new Set();
for (const q of interview) {
  for (const lang of locales) {
    const file = 'interview/' + q.path.replace(/\.ru\.mdx$/, '.' + lang + '.mdx');
    if (present(file) && !questions.has(file)) {
      questions.add(file);
      const source = read(file);
      if (source.trim()) inc(lang, 'interviewMDX');
      if (title(q, lang) || /^---\r?\n(?:(?!^---)[\s\S])*?^title:\s*\S+/m.test(source))
        inc(lang, 'interviewTitles');
      if (lang === 'ru') ruChars.interviewMDX += source.length;
    }
  }
}
const interviewFiles = files('interview');
for (const file of interviewFiles) {
  if (file.endsWith('.mdx') && !questions.has(file)) uncoveredFiles.push(file);
  const m = file.match(/\/\d+\.exercises(?:\.([a-zA-Z-]+))?\.json$/);
  if (!m) {
    if (file.endsWith('.exercises.json')) uncoveredFiles.push(file);
    continue;
  }
  const lang = m[1] ?? 'ru';
  const { exercises } = readJSON(file);
  if (!m[1])
    assert(
      exercises.every((e) => /[А-Яа-яЁё]/u.test(e.prompt)),
      file + ' needs explicit locale',
    );
  inc(lang, 'interviewExerciseFiles');
  inc(lang, 'interviewExercises', exercises.filter((e) => e.prompt?.trim()).length);
  inc(lang, 'interviewExplanations', exercises.filter((e) => e.explanation?.trim()).length);
}
const glossary = readJSON('apps/web/src/lib/glossary.data.json');
const tracks = readJSON('apps/web/src/lib/tracks.data.json');
for (const lang of locales) {
  const c = 'interview/flashcards-index.' + lang + '.json';
  if (present(c))
    inc(
      lang,
      'interviewCards',
      readJSON(c).cards.filter((e) => e.front?.trim() && e.back?.trim()).length,
    );
  inc(lang, 'glossary', glossary.filter((t) => t.term[lang]?.trim() && t.def[lang]?.trim()).length);
  inc(
    lang,
    'trackDescriptions',
    tracks.filter((t) =>
      lang === 'ru' ? t.description : lang === 'en' ? t.descriptionEn : t.descriptions?.[lang],
    ).length,
  );
}
inc(
  'ru',
  'onecGuideSteps',
  read('apps/web/src/components/onec/guide-script.ts').match(/^\s+coach:/gm)?.length ?? 0,
);

// One complete runnable module. Freeze keys, solutions, blanks, scoring, links, tests and Rust.
const pilot = 'rust-backpressure';
const module = manifests.find((m) => m.slug === pilot);
assert.deepEqual([...module.availableLanguages].sort(), [...locales].sort());
const uniqueText = new Map();
const distinct = (field, lang, value) => {
  assert(value?.trim(), field + ' missing in ' + lang);
  const key = field + ':' + value.trim().normalize('NFC');
  assert(!uniqueText.has(key), field + ' duplicated: ' + uniqueText.get(key) + ' / ' + lang);
  uniqueText.set(key, lang);
};
let baseline;
for (const lang of locales) {
  distinct('title', lang, title(module, lang));
  distinct('description', lang, module.descriptions[lang]);
  distinct('concept', lang, title(module.concepts[0], lang));
  const prefix = 'topics/' + pilot + '/';
  const lesson = prefix + 'theory/00-overview.' + lang + '.mdx';
  const task = prefix + 'exercises/01-practice.' + lang + '.yaml';
  assert(registered.has(lesson) && registered.has(task));
  const [empty, front, body] = read(lesson)
    .replaceAll('\r\n', '\n')
    .split(/^---\n/gm);
  assert.equal(empty, '');
  const { title: heading, ...meta } = yaml(front);
  assert.equal(heading, title(module.concepts[0], lang));
  const blocks = body.match(/^\x60{3}[\s\S]*?^\x60{3}$/gm);
  assert.equal(blocks?.length, 1);
  const links = [...body.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  distinct(
    'body',
    lang,
    body
      .replace(/^#.*$/gm, '')
      .replace(blocks[0], '')
      .replace(/^\[.*$/gm, '')
      .trim(),
  );
  const core = yaml(read(task)).exercises.map(({ prompt, explanation, ...fixed }) => {
    distinct('prompt/' + fixed.id, lang, prompt);
    if (fixed.type === 'theory-quiz') distinct('explanation/' + fixed.id, lang, explanation);
    // For this topic every choice is literal Rust, not prose.
    return fixed;
  });
  assert.equal(core.length, 3);
  const signature = { meta, blocks, links, core };
  baseline ??= signature;
  assert.deepEqual(signature, baseline, 'Pilot functionality changed in ' + lang);
}
const drafts = present('interview-staging')
  ? files('interview-staging').filter((x) => x.endsWith('.mdx')).length
  : null;
const missingFromRu = Object.fromEntries(
  locales
    .slice(1)
    .map((lang) => [
      lang,
      Object.fromEntries(
        categories.map((key) => [key, Math.max(0, counts.ru[key] - counts[lang][key])]),
      ),
    ]),
);
const report = {
  note: 'Source coverage, not linguistic quality. No fallback credit. File totals and item totals overlap.',
  counts,
  missingFromRu,
  ruChars,
  approvedDigests,
  draftsExcluded: drafts,
  uncoveredFiles,
  hardcodedOutsideCounts: [
    '1C runtime and simulator messages',
    'UI and authored strings embedded in TSX or interactive diagrams',
  ],
  pilot: {
    slug: pilot,
    languages: locales.length,
    exercisesPerLanguage: 3,
    structuralParity: true,
  },
  languagesByTopic: nativelyAvailable,
};
console.log(JSON.stringify(report, null, 2));
if (
  uncoveredFiles.length ||
  (process.argv.includes('--require-all') &&
    Object.values(missingFromRu).some((row) => Object.values(row).some(Boolean)))
)
  process.exitCode = 1;
