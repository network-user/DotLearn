import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';

import { createProcessor } from '@mdx-js/mdx';
import { parse } from 'yaml';

const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 20);
const asModule = (value) =>
  'export default JSON.parse(' + JSON.stringify(JSON.stringify(value)) + ');';
const read = (file) => readFileSync(file, 'utf8');

export const interviewAssetsPlugin = (web, options) => {
  const root = resolve(web, '../../interview');
  const processor = createProcessor({
    ...options,
    outputFormat: 'function-body',
    development: false,
  });
  const revision = hash(
    [
      'interview-assets-v1',
      ...[
        'vite.config.ts',
        'vite-plugin-interview-assets.mjs',
        'remark-concept-links.mjs',
        'src/lib/shiki-themes.ts',
        'src/lib/glossary-terms.mjs',
        '../../pnpm-lock.yaml',
      ].map((file) => read(join(web, file))),
    ].join('\n'),
  );
  const sources = new Map();
  const catalogs = new Map();
  const entrypoints = {};
  const languages = new Set(
    readdirSync(join(web, 'src/locales'))
      .filter((name) => name.endsWith('.json'))
      .map((name) => name.slice(0, -5)),
  );
  const files = new Map();
  const questions = JSON.parse(read(join(root, 'index.json')));
  for (const q of questions) {
    if (!/^[a-z0-9-]+$/.test(q.category) || !Number.isSafeInteger(q.id))
      throw new Error('Bad interview path');
    if (!files.has(q.category)) {
      const byId = new Map();
      for (const name of readdirSync(join(root, q.category))) {
        const match = /^(\d+)\.(?:([a-zA-Z-]+)\.mdx|exercises(?:\.([a-zA-Z-]+))?\.json)$/.exec(
          name,
        );
        if (!match) continue;
        const id = Number(match[1]);
        if (!byId.has(id)) byId.set(id, []);
        byId.get(id).push({
          name,
          locale: match[2] ?? match[3] ?? 'ru',
          theory: Boolean(match[2]),
        });
      }
      files.set(q.category, byId);
    }
    for (const { name, locale, theory } of files.get(q.category).get(q.id) ?? []) {
      if (!languages.has(locale)) throw new Error('Unknown interview locale in ' + name);
      if (!catalogs.has(locale)) catalogs.set(locale, {});
      const catalog = catalogs.get(locale);
      const entry = (catalog[q.id] ??= {});
      const path = join(root, q.category, name);
      const source = read(path);
      const key = name.replace(/\.(mdx|json)$/, '') + '-' + hash(revision + source) + '.js';
      if (theory) {
        entry.article = key;
        if (locale !== 'ru' && locale !== 'en') {
          const fm = parse(source.split(/^---\s*$/m, 3)[1] ?? '');
          if (fm?.lang !== locale || fm.id !== q.id || !fm.title || fm.category !== q.category)
            throw new Error('Bad interview frontmatter: ' + name);
          entry.title = fm.title;
          entry.category = fm.categoryLabel;
          entry.stage = fm.stageLabel;
        }
      } else {
        entry.exercises = key;
      }
      sources.set(key, { path, theory });
    }
  }
  for (const [locale, catalog] of catalogs) {
    const body = asModule(catalog);
    const key = 'catalog-' + locale + '-' + hash(body) + '.js';
    sources.set(key, { body });
    entrypoints[locale] = key;
  }

  const compile = async ({ path, theory, body }) => {
    if (body) return body;
    const source = read(path);
    if (!theory) return asModule(JSON.parse(source));
    const code = await processor.process({ path, value: source });
    return 'export default async function createInterviewContent(){\n' + String(code) + '\n}';
  };
  return {
    name: 'dotlearn-interview-assets',
    config: () => ({
      define: { __INTERVIEW_CATALOGS__: JSON.stringify(entrypoints) },
    }),
    configureServer(server) {
      server.watcher.add(root);
      server.middlewares.use('/assets/interview/', async (req, res, next) => {
        const key = (req.url ?? '').split('?')[0].replace(/^\//, '');
        const file = sources.get(key);
        if (!file) return next();
        try {
          const body = await compile(file);
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(body);
        } catch (error) {
          next(error);
        }
      });
    },
    handleHotUpdate({ file, server }) {
      if (file.startsWith(root + sep)) return server.restart();
    },
    async writeBundle({ dir }) {
      if (!dir) throw new Error('Missing output directory for interview assets');
      const output = join(dir, 'assets/interview');
      await mkdir(output, { recursive: true });
      for (const [key, file] of sources) {
        await writeFile(join(output, key), await compile(file));
      }
    },
  };
};
