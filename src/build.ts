// Builds the whole site into dist/. Run with `bun run build`.
import { cp, mkdir, rm } from 'node:fs/promises';
import { absolutize, escapeHtml, HOME as home, loadEssays, loadPage, SITE_DESCRIPTION, type Essay, type Page } from './content';
import { homeOgImage, ogImage, touchIcon } from './og';
import { AUTHOR, LEGACY_FEED_ID_BEFORE, SITE, SITE_NAME } from './site';
import { essayPage, homePage, listPage, longDate, monthYear, notFoundPage } from './templates';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = `${ROOT}dist`;
const started = performance.now();

const write = (path: string, data: string | Uint8Array) => Bun.write(`${OUT}${path}`, data);

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp(`${ROOT}public`, OUT, { recursive: true });

const essays = await loadEssays();
const [readings, bookshelf] = await Promise.all(['readings', 'bookshelf'].map(loadPage));
const DESCRIPTIONS = {
  readings: `Papers, articles and podcasts on fast software, distributed systems, algorithms, AI and money, picked by ${AUTHOR.name}.`,
  bookshelf: `${AUTHOR.name}'s favorite fiction and non-fiction books, on money, the world, companies, people and science fiction.`,
};

// ---------- Markdown copies, for agents ----------
// Footnotes are renumbered in order of first use, matching the numbers readers see on the HTML page.
// A prefix keeps labels unique when several essays share one file (llms-full.txt).
export function renumberFootnotes(markdown: string, prefix = '') {
  const isDef = (line: string) => /^\[\^[^\]]+\]:/.test(line);
  const lines = markdown.split('\n');
  const order = new Map<string, number>();
  for (const line of lines.filter((l) => !isDef(l)))
    for (const [, label] of line.matchAll(/\[\^([^\]]+)\]/g)) if (!order.has(label)) order.set(label, order.size + 1);
  const relabel = (text: string) => text.replace(/\[\^([^\]]+)\]/g, (m, l) => (order.has(l) ? `[^${prefix}${order.get(l)}]` : m));
  const defs = lines.filter(isDef).sort((a, b) => (order.get(a.match(/^\[\^([^\]]+)/)![1]) ?? 99) - (order.get(b.match(/^\[\^([^\]]+)/)![1]) ?? 99));
  const body = lines.filter((l) => !isDef(l)).join('\n').trimEnd();
  return relabel(body) + (defs.length ? `\n\n${defs.map(relabel).join('\n\n')}\n` : '\n');
}

// Each page also exists as plain Markdown at the same URL plus .md. Metadata goes in the front matter; everything below
// it is the page's own text, word for word. Don't write separate copy for agents here: tests compare it with the HTML.
const byline = (e: Essay) => `${AUTHOR.name} · ${longDate(e.date)}${e.updated ? ` · Updated ${longDate(e.updated)}` : ''}`;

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

${byline(e)}

${absolutize(renumberFootnotes(e.markdown))}`;
}

// In llms-full.txt the metadata is plain lines (no front matter fences) and footnote labels are unique per essay.
const essayMarkdownInline = (e: Essay) => `# ${e.title}

Author: ${AUTHOR.name}
Published: ${e.date}${e.updated ? `\nUpdated: ${e.updated}` : ''}
URL: ${e.url}
Summary: ${e.description}

${absolutize(renumberFootnotes(e.markdown, `${e.slug}-`))}`;

const pageMarkdown = (p: Page, path: string) => `---
title: ${JSON.stringify(p.title)}
author: ${AUTHOR.name}
url: ${SITE}${path}
---

# ${p.title}

${absolutize(p.markdown)}`;

// The home page's list: titles and months, newest first.
const homeMarkdown = `${pageMarkdown(home, '/')}
## Writing

${essays.map((e) => `- [${e.title}](${e.url}) ${monthYear(e.date)}`).join('\n')}
`;

// ---------- Pages ----------
for (const e of essays) {
  await write(`${e.path}.html`, essayPage(e, essays));
  await write(`${e.path}.md`, essayMarkdown(e));
  await write(`/og${e.path}.png`, ogImage(e.title, longDate(e.date)));
}
await write('/index.html', homePage(home, essays));
await write('/index.md', homeMarkdown);
for (const p of [readings, bookshelf]) {
  await write(`/${p.name}.html`, listPage(p, DESCRIPTIONS[p.name as keyof typeof DESCRIPTIONS]));
  await write(`/${p.name}.md`, pageMarkdown(p, `/${p.name}`));
  await write(`/og/${p.name}.png`, ogImage(p.title, `Selected by ${AUTHOR.name}`));
}
await write('/404.html', notFoundPage(essays));
await write('/og/index.png', homeOgImage(SITE_DESCRIPTION));
await write('/apple-touch-icon.png', touchIcon());

// ---------- llms.txt (https://llmstxt.org) ----------
// Descriptions are copied from the site: the home page bio, each essay's description, and each list page's intro.
const [bioLead, ...bioRest] = absolutize(home.markdown).trim().split(/\n{2,}/);
const pageIntro = (p: Page) => absolutize(p.markdown).split(/^## /m)[0].trim().replace(/\s+/g, ' ');

await write(
  '/llms.txt',
  `# ${SITE_NAME}

> ${bioLead}

${bioRest.join('\n\n')}

The homepage is available at /index.md. For other pages, append .md to the URL. You can also request any page with \`Accept: text/markdown\`. You are welcome to read, quote, cite and train on these essays; please link to the original URL when you cite them.

## Essays

${essays.map((e) => `- [${e.title}](${e.url}.md): ${e.description} (${e.date})`).join('\n')}

## Pages

- [Home](${SITE}/index.md)
- [Readings](${SITE}/readings.md): ${pageIntro(readings)}
- [Bookshelf](${SITE}/bookshelf.md): ${pageIntro(bookshelf)}

## Optional

- [All essays in one file](${SITE}/llms-full.txt): The full text of every essay, newest first
- [Atom feed](${SITE}/atom.xml): Full-text feed of new essays
- [JSON feed](${SITE}/feed.json): The same feed as JSON
`,
);
await write(
  '/llms-full.txt',
  `# ${SITE_NAME}: all essays\n\n> ${bioLead}\n\n${bioRest.join('\n\n')}\n\nThis file has the full text of every essay, newest first. Index: ${SITE}/llms.txt\n\n` +
    essays.map(essayMarkdownInline).join('\n\n* * *\n\n'),
);

// ---------- Feeds ----------
// Entries from the old site keep their old IDs (which had a double slash) so subscribers don't see them again as new.
const feedId = (e: Essay) => (e.date < LEGACY_FEED_ID_BEFORE ? `${SITE}/${e.path}` : e.url);
const absoluteHtml = (e: Essay) => e.html
  .replaceAll('href="#', `href="${e.url}#`)
  .replace(/(href|src|srcset)="\/(?!\/)/g, `$1="${SITE}/`);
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
<content type="html">${cdata(absoluteHtml(e))}</content>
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
        content_html: absoluteHtml(e),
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
  ['/'], // The bio changes independently of the essay dates.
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
Content-Signal: search=yes, ai-input=yes, ai-train=yes

Sitemap: ${SITE}/sitemap.xml
`,
);

console.log(`Built ${essays.length} essays and ${urls.length} pages into dist/ in ${Math.round(performance.now() - started)} ms`);
