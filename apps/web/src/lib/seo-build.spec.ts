import { describe, expect, it } from 'vitest';

// Build scripts are plain Node ESM; no package types for the suite.
// @ts-expect-error — untyped build script
import { interviewResource, renderPageShell } from '../../scripts/seo-lib.mjs';
// @ts-expect-error — untyped build script
import { buildRobots, buildSitemap } from '../../scripts/seo-artifacts.mjs';

describe('buildSitemap', () => {
  it('links real bilingual counterparts without inventing modification dates', () => {
    const xml = buildSitemap(
      'https://example.com',
      [
        { slug: 'git', manifest: { availableLanguages: ['ru', 'en'] } },
        { slug: 'only-ru', manifest: { availableLanguages: ['ru'] } },
      ],
      [{ id: 21, path: 'example.ru.mdx' }],
    );
    expect(xml).not.toContain('<lastmod>');
    expect(xml).toContain('<loc>https://example.com/en/topics/git</loc>');
    expect(xml).toContain('hreflang="ru" href="https://example.com/topics/git"');
    expect(xml).toContain('hreflang="en" href="https://example.com/en/topics/git"');
    expect(xml).not.toContain('<loc>https://example.com/en/topics/only-ru</loc>');
    expect(xml).toContain('<loc>https://example.com/en/interview/21</loc>');
    expect(xml).not.toContain('<loc>https://example.com/spa.html</loc>');
  });
});

describe('buildRobots', () => {
  it('uses the same exclusions for all crawlers and never publishes an admin route', () => {
    const text = buildRobots('https://example.com');
    expect(text).toContain('Disallow: /search');
    expect(text).toContain('Disallow: /library');
    expect(text).toContain('Disallow: /analytics');
    expect(text).toContain('Disallow: /en/analytics');
    expect(text).not.toContain('/admin');
    expect(text).toContain('User-agent: GPTBot');
    expect(text.lastIndexOf('User-agent:')).toBeLessThan(text.indexOf('Disallow:'));
    expect(text).toContain('Allow: /');
    expect(text).toContain('Sitemap: https://example.com/sitemap.xml');
  });
});

describe('prerendered SEO', () => {
  const shell =
    '<html lang="ru"><head><title>Home</title><meta name="description" content="Generic intro"></head><body><div id="root"></div></body></html>';

  it('keeps one route description and treats dollar sequences as literal content', () => {
    const result = renderPageShell(shell, {
      lang: 'en',
      title: 'The $& token',
      head: '<meta name="description" content="The $&amp; token">',
      body: "<pre>$&amp; $' $` $$</pre>",
    });
    expect(result.match(/<meta name="description"/g)).toHaveLength(1);
    expect(result).not.toContain('Generic intro');
    expect(result).toContain('<title>The $&amp; token</title>');
    expect(result).toContain('<div id="root"><pre>$&amp; $\' $` $$</pre></div>');
  });

  it('serves a nonindexable fallback without public page metadata', () => {
    const result = renderPageShell(shell, {
      lang: 'ru',
      title: '.learn',
      robots: 'noindex,nofollow',
    });
    expect(result).toContain('name="robots" content="noindex,nofollow"');
    expect(result).not.toContain('rel="canonical"');
    expect(result).not.toContain('name="description"');
  });

  it('describes an authored interview answer as a learning resource', () => {
    expect(
      interviewResource(
        'en',
        'https://example.com/en/interview/21',
        'Question?',
        'Answer summary.',
      ),
    ).toMatchObject({
      '@type': 'LearningResource',
      inLanguage: 'en',
      name: 'Question?',
      description: 'Answer summary.',
      url: 'https://example.com/en/interview/21',
    });
  });
});
