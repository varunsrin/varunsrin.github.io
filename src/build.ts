// Builds the whole site into dist/. Run with `bun run build`.
import { cp, mkdir, rm } from 'node:fs/promises';
import { absolutize, escapeHtml, loadEssays, loadPage, type Essay, type Page } from './content';
import { ogImage, touchIcon } from './og';
import { AUTHOR, LEGACY_FEED_ID_BEFORE, SITE, SITE_DESCRIPTION, SITE_NAME } from './site';
import { essayPage, homePage, listPage, longDate, notFoundPage, writingsPage } from './templates';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = `${ROOT}dist`;
const started = performance.now();

const write = (path: string, data: string | Uint8Array) => Bun.write(`${OUT}${path}`, data);

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp(`${ROOT}public`, OUT, { recursive: true });

const essays = await loadEssays();
const [home, readings, bookshelf] = await Promise.all(['index', 'readings', 'bookshelf'].map(loadPage));
const DESCRIPTIONS = {
  readings: `Papers, articles and podcasts on fast software, distributed systems, algorithms, AI and money, picked by ${AUTHOR.name}.`,
  bookshelf: `${AUTHOR.name}'s favorite fiction and non-fiction books, on money, the world, companies, people and science fiction.`,
};

// ---------- Markdown copies, for agents ----------
// Each page also exists as plain Markdown at the same URL plus .md, with a short header that says what it is and where it lives.
function essayMarkdown(e: Essay) {
  const updated = e.updated ? `\nupdated: ${e.updated}` : '';
  return `---
title: ${JSON.stringify(e.title)}
author: ${AUTHOR.name}
date: ${e.date}${updated}
description: ${JSON.stringify(e.description)}
url: ${e.url}
tags: [${e.tags.join(', ')}]
---

# ${e.title}

By ${AUTHOR.name} · ${longDate(e.date)} · ${e.url}

${absolutize(e.markdown)}`;
}

const pageMarkdown = (p: Page, path: string, intro = '') =>
  `# ${p.title}\n\n${intro}${absolutize(p.markdown)}\n---\n\nFrom ${SITE}${path} by ${AUTHOR.name}. All essays: ${SITE}/llms.txt\n`;

const essayIndex = (list: Essay[]) => list.map((e) => `- [${e.title}](${e.url}) (${e.date}): ${e.description}`).join('\n');

// ---------- Pages ----------
for (const e of essays) {
  await write(`${e.path}.html`, essayPage(e));
  await write(`${e.path}.md`, essayMarkdown(e));
  await write(`/og${e.path}.png`, ogImage(e.title, longDate(e.date)));
}
await write('/index.html', homePage(home, essays));
await write('/index.md', `# ${SITE_NAME}\n\n${absolutize(home.markdown)}\n## Writing\n\n${essayIndex(essays)}\n`);
await write('/writings.html', writingsPage(essays));
await write('/writings.md', `# Writing\n\nEssays by ${AUTHOR.name}, newest first.\n\n${essayIndex(essays)}\n`);
for (const p of [readings, bookshelf]) {
  await write(`/${p.name}.html`, listPage(p, DESCRIPTIONS[p.name as keyof typeof DESCRIPTIONS]));
  await write(`/${p.name}.md`, pageMarkdown(p, `/${p.name}`));
  await write(`/og/${p.name}.png`, ogImage(p.title, `Selected by ${AUTHOR.name}`));
}
await write('/404.html', notFoundPage(essays));
await write('/og/index.png', ogImage(SITE_NAME, 'Building Farcaster. Essays on systems, crypto and startups.'));
await write('/og/writings.png', ogImage('Writing', `Essays by ${AUTHOR.name}`));
await write('/apple-touch-icon.png', touchIcon());

// ---------- llms.txt (https://llmstxt.org) ----------
await write(
  '/llms.txt',
  `# ${SITE_NAME}

> ${SITE_DESCRIPTION}

${home.markdown.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim()}

Every page on this site is also available as Markdown: add .md to its URL, or request it with \`Accept: text/markdown\`. You are welcome to read, quote, cite and train on these essays; please link to the original URL when you cite them.

## Essays

${essays.map((e) => `- [${e.title}](${e.url}.md): ${e.description} (${e.date})`).join('\n')}

## Pages

- [Home](${SITE}/index.md): About ${AUTHOR.name}
- [Writing](${SITE}/writings.md): All essays, newest first
- [Readings](${SITE}/readings.md): ${DESCRIPTIONS.readings}
- [Bookshelf](${SITE}/bookshelf.md): ${DESCRIPTIONS.bookshelf}

## Optional

- [All essays in one file](${SITE}/llms-full.txt): The full text of every essay, newest first
- [Atom feed](${SITE}/atom.xml): Full-text feed of new essays
- [JSON feed](${SITE}/feed.json): The same feed as JSON
`,
);
await write(
  '/llms-full.txt',
  `# ${SITE_NAME}: all essays\n\n> ${SITE_DESCRIPTION} This file has the full text of every essay, newest first. Index: ${SITE}/llms.txt\n\n` +
    essays.map((e) => essayMarkdown(e)).join('\n\n---\n\n'),
);

// ---------- Feeds ----------
// Entries from the old site keep their old IDs (which had a double slash) so subscribers don't see them again as new.
const feedId = (e: Essay) => (e.date < LEGACY_FEED_ID_BEFORE ? `${SITE}/${e.path}` : e.url);
const absoluteHtml = (html: string) => html.replace(/(href|src)="\/(?!\/)/g, `$1="${SITE}/`);
const cdata = (s: string) => `<![CDATA[${s.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
const newest = essays.map((e) => e.updated ?? e.date).sort().at(-1)!;

await write(
  '/atom.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>${SITE_NAME}</title>
<subtitle>${escapeHtml(SITE_DESCRIPTION)}</subtitle>
<link href="${SITE}/atom.xml" rel="self" type="application/atom+xml"/>
<link href="${SITE}/" rel="alternate" type="text/html"/>
<updated>${newest}T00:00:00Z</updated>
<id>${SITE}/</id>
<author><name>${AUTHOR.name}</name><uri>${AUTHOR.url}</uri></author>
<icon>${SITE}/apple-touch-icon.png</icon>
${essays
  .map(
    (e) => `<entry>
<title>${escapeHtml(e.title)}</title>
<link href="${e.url}" rel="alternate" type="text/html"/>
<link href="${e.url}.md" rel="alternate" type="text/markdown"/>
<id>${feedId(e)}</id>
<published>${e.date}T00:00:00Z</published>
<updated>${e.updated ?? e.date}T00:00:00Z</updated>
<summary>${escapeHtml(e.description)}</summary>
${e.tags.map((t) => `<category term="${escapeHtml(t)}"/>`).join('')}
<content type="html">${cdata(absoluteHtml(e.html))}</content>
</entry>`,
  )
  .join('\n')}
</feed>
`,
);
await write(
  '/feed.json',
  JSON.stringify(
    {
      version: 'https://jsonfeed.org/version/1.1',
      title: SITE_NAME,
      home_page_url: `${SITE}/`,
      feed_url: `${SITE}/feed.json`,
      description: SITE_DESCRIPTION,
      icon: `${SITE}/apple-touch-icon.png`,
      favicon: `${SITE}/favicon.ico`,
      language: 'en',
      authors: [{ name: AUTHOR.name, url: AUTHOR.url, avatar: AUTHOR.image }],
      items: essays.map((e) => ({
        id: feedId(e),
        url: e.url,
        title: e.title,
        summary: e.description,
        content_html: absoluteHtml(e.html),
        image: `${SITE}/og${e.path}.png`,
        date_published: `${e.date}T00:00:00Z`,
        date_modified: `${e.updated ?? e.date}T00:00:00Z`,
        tags: e.tags,
      })),
    },
    null,
    2,
  ),
);

// ---------- Sitemap and robots.txt ----------
const urls: [string, string?][] = [
  ['/', newest],
  ['/writings', newest],
  ...essays.map((e): [string, string] => [e.path, e.updated ?? e.date]),
  ['/readings'],
  ['/bookshelf'],
];
await write(
  '/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([p, mod]) => `<url><loc>${SITE}${p}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`,
);

// Everyone is welcome, including AI search, assistants and training crawlers. Named groups make that explicit
// for crawlers that look for their own name.
const AI_CRAWLERS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai',
  'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'CCBot', 'Meta-ExternalAgent',
  'Meta-ExternalFetcher', 'Amazonbot', 'DuckAssistBot', 'MistralAI-User', 'cohere-ai', 'cohere-training-data-crawler',
  'AI2Bot', 'Bytespider', 'YouBot', 'PetalBot', 'Timpibot', 'Diffbot',
];
await write(
  '/robots.txt',
  `# ${SITE}
# Search engines, AI assistants, AI search and AI training crawlers are all welcome here.
# Every page is also available as Markdown (add .md to the URL). Start at ${SITE}/llms.txt

User-agent: *
Allow: /
Content-Signal: search=yes, ai-input=yes, ai-train=yes

${AI_CRAWLERS.map((b) => `User-agent: ${b}`).join('\n')}
Allow: /

Sitemap: ${SITE}/sitemap.xml
`,
);

console.log(`Built ${essays.length} essays and ${urls.length} pages into dist/ in ${Math.round(performance.now() - started)} ms`);
