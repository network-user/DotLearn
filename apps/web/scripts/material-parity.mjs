// Locale-independent parity check. Parse MDX; never evaluate it. A changed
// source fingerprint requires a deliberate review of every translated sibling.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMdx from 'remark-mdx';
import remarkFrontmatter from 'remark-frontmatter';
import { parse as yaml } from 'yaml';

const root = fileURLToPath(new URL('../../../topics/', import.meta.url));
const parser = unified().use(remarkParse).use(remarkFrontmatter).use(remarkGfm).use(remarkMdx);
const normalize = (s) => s.normalize('NFC').replace(/\s+/gu, ' ').trim();
const scripts = {
  ru: /\p{Script=Cyrillic}/u,
  ar: /\p{Script=Arabic}/u,
  hi: /\p{Script=Devanagari}/u,
  'zh-Hans': /\p{Script=Han}/u,
  ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u,
  ko: /\p{Script=Hangul}/u,
};
const strip = (key, value) => (['position', 'data'].includes(key) ? undefined : value);

export function parseLesson(text) {
  const tree = parser.parse(text);
  const prose = [];
  function shape(node) {
    if (node.type === 'text') return undefined;
    if (node.type === 'yaml') {
      const { title, ...fixed } = yaml(node.value);
      prose.push(title);
      return { type: 'yaml', fixed };
    }
    const { children, ...fixed } = node;
    if (['heading', 'paragraph', 'tableCell'].includes(node.type)) {
      const collect = (n) =>
        n.type === 'text' ? n.value : (n.children ?? []).map(collect).join(' ');
      prose.push(collect(node));
    }
    if (children) fixed.children = children.map(shape).filter(Boolean);
    return fixed;
  }
  return { fixed: JSON.parse(JSON.stringify(shape(tree), strip)), prose };
}

// Only named, user-facing text slots can change. In particular a field called
// "prompt" inside a test fixture is data, not a string for translators.
export function parseTasks(text, proseChoices = []) {
  const obj = yaml(text);
  const prose = [];
  const translatable = (item, field) => {
    if (!Object.hasOwn(item, field)) return;
    assert.equal(typeof item[field], 'string');
    prose.push(item[field]);
    item[field] = null;
  };
  function exercise(item, id) {
    for (const field of ['prompt', 'explanation']) translatable(item, field);
    if (item.hints)
      item.hints = item.hints.map((s) => {
        prose.push(s);
        return null;
      });
    if (proseChoices.includes(id))
      for (const choice of item.choices ?? []) translatable(choice, 'text');
    for (const variant of item.variants ?? []) exercise(variant, id);
  }
  for (const item of obj.exercises ?? []) exercise(item, item.id);
  for (const card of obj.cards ?? []) {
    translatable(card, 'front');
    translatable(card, 'back');
  }
  assert(prose.length, 'No recognized prose; register a schema-specific extractor.');
  return { fixed: obj, prose };
}

export function checkTranslation(source, target, lang, path, english) {
  assert.deepEqual(
    target.fixed,
    source.fixed,
    path + ' — immutable structure, code or test changed',
  );
  assert.equal(target.prose.length, source.prose.length, path + ' — missing text slot');
  for (let i = 0; i < source.prose.length; i++) {
    const original = normalize(source.prose[i]);
    const text = normalize(target.prose[i]);
    if (!original) {
      assert(!text, path + ' — extra prose');
      continue;
    }
    const label = path + ' #' + i;
    assert(
      text && !/^(?:TODO|TBD|FIXME|N\/A|…|\.\.\.)$/iu.test(text),
      label + ' empty/placeholder',
    );
    if ((original.match(/\p{L}/gu) ?? []).length < 8) continue; // short technical labels can coincide
    assert.notEqual(text, original, label + ' identical to source');
    if (english && lang !== 'en' && english.prose[i])
      assert.notEqual(text, normalize(english.prose[i]), label + ' copied from English');
    if (scripts[lang]) assert(scripts[lang].test(text), label + ' wrong script');
    if (lang !== 'ru')
      assert(!/\p{Script=Cyrillic}{3}/u.test(text), label + ' unexpected Cyrillic');
  }
}

export function checkCohorts(manifests, plan) {
  const result = {};
  for (const m of manifests) {
    if (!m.availableLanguages.some((l) => l !== 'ru' && l !== 'en') && !Object.hasOwn(plan, m.slug))
      continue;
    const cfg = plan[m.slug];
    assert(cfg, 'Register a translation review batch for ' + m.slug);
    const { slug } = m;
    assert.equal(m.primaryLanguage, 'ru', 'This validation profile uses Russian as source.');
    assert.deepEqual(
      [...m.availableLanguages].sort(),
      [...cfg.languages].sort(),
      slug + ' locale set',
    );
    const files = readdirSync(join(root, slug), { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && /\.(?:mdx|yaml)$/.test(f.name))
      .map((f) =>
        join(f.parentPath, f.name)
          .slice(join(root, slug).length + 1)
          .replaceAll('\\', '/'),
      )
      .sort();
    const raw = (p) => readFileSync(join(root, slug, p), 'utf8').replaceAll('\r\n', '\n');
    const originals = files.filter((p) => /\.ru\.(mdx|yaml)$/.test(p));
    assert(originals.length > 0, slug + ' missing source');
    const localized = (p, lang) => p.replace(/\.ru\.(mdx|yaml)$/, '.' + lang + '.$1');
    assert.deepEqual(
      files,
      cfg.languages.flatMap((l) => originals.map((p) => localized(p, l))).sort(),
      slug + ' incomplete material files',
    );
    const sourceMetadata = [
      m.title,
      m.descriptions.ru,
      m.concepts.map((c) => [c.id, c.title]),
      m.sources?.map((s) => [s.url, s.title]),
    ];
    const digest = createHash('sha256')
      .update(JSON.stringify([sourceMetadata, originals.map((p) => [p, raw(p)])]))
      .digest('hex');
    result[slug] = digest;
    if (process.argv.includes('--show-source-digest')) console.error(slug, digest);
    assert.equal(
      digest,
      cfg.sourceSha256,
      slug + ' source changed: review all translated siblings before updating the fingerprint',
    );
    for (const p of originals) {
      const parse = (f) =>
        p.endsWith('.mdx') ? parseLesson(raw(f)) : parseTasks(raw(f), cfg.proseChoices);
      const source = parse(p),
        english = cfg.languages.includes('en') ? parse(localized(p, 'en')) : undefined;
      const used = new Set();
      for (const lang of cfg.languages.filter((l) => l !== 'ru')) {
        const path = localized(p, lang);
        const target = parse(path);
        checkTranslation(source, target, lang, path, english);
        const body = target.prose.map(normalize).join('\n');
        assert(!used.has(body), path + ' duplicate of another locale');
        used.add(body);
      }
    }
  }
  assert.deepEqual(Object.keys(result).sort(), Object.keys(plan).sort(), 'Missing approved module');
  return result;
}
