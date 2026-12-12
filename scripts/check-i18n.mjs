import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, '..', 'apps', 'web', 'src', 'locales');
const uiLocales = ['es', 'pt', 'fr', 'de', 'ar', 'hi', 'zh-Hans', 'ja', 'ko', 'tr'];
// Secondary tools can deliberately fall back to English. A missing string on
// the learning path is an error; don't silently turn fallback into coverage.
const required =
  /^(common|nav|search|home|topic|runners|theme|nextAction|help|personalize|tracks|notFound|addTopic)\.|^settings\.(?:language\.|contentLanguage)/;
const suffix = /_(?:zero|one|two|few|many|other)$/;
const base = (key) => key.replace(suffix, '');
const problems = [];
function flatten(value, prefix = '', result = new Map()) {
  if (typeof value === 'string') {
    if (!value.trim() || result.has(prefix)) problems.push('Empty or duplicate string: ' + prefix);
    result.set(prefix, value);
  } else if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [k, v] of Object.entries(value)) flatten(v, prefix ? prefix + '.' + k : k, result);
  } else {
    problems.push('Non-string translation: ' + prefix);
  }
  return result;
}
const load = (locale) => flatten(JSON.parse(readFileSync(join(dir, locale + '.json'), 'utf8')));
const fields = (s) => (s.match(/{{[^{}]*}}|<\/?[\w-]+>/g) ?? []).sort().join(' ');
const keys = (dictionary) => new Set(Array.from(dictionary.keys(), base));
const en = load('en');
const reference = keys(en);
const expected = new Set(['ru', 'en', ...uiLocales].map((lang) => lang + '.json'));
for (const name of readdirSync(dir).filter((file) => file.endsWith('.json'))) {
  if (!expected.has(name)) problems.push('Unregistered locale: ' + name);
}
function audit(locale, full) {
  const values = load(locale);
  const known = keys(values);
  for (const key of reference) {
    if ((full || required.test(key)) && !known.has(key)) problems.push(locale + ' missing ' + key);
  }
  for (const [key, text] of values) {
    const id = base(key);
    if (!reference.has(id)) {
      problems.push(locale + ' unknown ' + key);
      continue;
    }
    const source = en.get(key) ?? en.get(id) ?? en.get(id + '_other');
    if (!full && (!source || fields(text) !== fields(source))) {
      problems.push(locale + ' interpolation or tag mismatch: ' + key);
    }
    // A non-inflected label is a valid count form. If plural suffixes are
    // provided instead, all categories of this locale must be covered.
    if (!full && suffix.test(key) && !values.has(id)) {
      for (const form of new Intl.PluralRules(locale).resolvedOptions().pluralCategories) {
        if (!values.has(id + '_' + form))
          problems.push(locale + ' missing plural ' + id + '_' + form);
      }
    }
  }
  if (!full) {
    const nonEnglish = [...values].filter(([key, text]) => text !== en.get(key)).length;
    if (nonEnglish < values.size * 0.8)
      problems.push(locale + ' appears to duplicate the English locale');
    console.log(
      locale +
        ': ' +
        known.size +
        '/' +
        reference.size +
        ' localized, ' +
        (reference.size - known.size) +
        ' English fallbacks',
    );
  }
}
audit('ru', true);
for (const locale of uiLocales) audit(locale, false);
if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exitCode = 1;
} else {
  console.log('i18n OK: RU/EN key parity, 12 UI languages, all core messages present.');
}
