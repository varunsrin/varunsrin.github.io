// Checks the built site in dist/ for the things search engines and agents depend on. Run `bun run build` first.
import { describe, expect, test } from 'bun:test';
import { Marked } from 'marked';
import footnote from 'marked-footnote';
import { readdir } from 'node:fs/promises';
import { SITE } from '../src/site';

const DIST = new URL('../dist', import.meta.url).pathname;
const files = (await readdir(DIST, { recursive: true })).map((f) => `/${f}`);
const pages = files.filter((f) => f.endsWith('.html') && f !== '/404.html');
const read = (f: string) => Bun.file(DIST + f).text();
const urlPath = (f: string) => (f === '/index.html' ? '/' : f.replace(/\.html$/, ''));
const exists = (path: string) => {
  const p = path.split('#')[0].split('?')[0];
  return p === '/' || files.includes(p) || files.includes(`${p}.html`);
};

// The words a reader sees, ignoring markup, spacing and typographic quotes and dashes.
const words = (html: string) =>
  html
    .replace(/<img[^>]*>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/—/g, '---')
    .replace(/–/g, '--')
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');
const renderMarkdown = (markdown: string) =>
  new Marked({ gfm: true }).use(footnote({ prefixId: 'fn:', description: 'Notes' })).parse(markdown) as string;

describe.each(pages)('%s', (file) => {
  test('the Markdown copy says exactly what the page says', async () => {
    const main = (await read(file)).match(/<main>([\s\S]*?)(?:<nav class="more"|<\/main>)/)![1];
    const markdown = (await read(file.replace(/\.html$/, '.md'))).replace(/^---\n[\s\S]*?\n---\n/, '');
    // The bookshelf page shows fiction in a second column, so compare its groups in any order.
    const parts = (s: string) => (file === '/bookshelf.html' ? s.split(/(?=<h2)/).map(words).sort() : words(s));
    expect(parts(renderMarkdown(markdown))).toEqual(parts(main));
  });

  test('one h1, canonical, description, JSON-LD and Markdown copy', async () => {
    const html = await read(file);
    expect(html.match(/<h1[\s>]/g)?.length).toBe(1);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
    expect(canonical).toBe(SITE + urlPath(file));
    expect(html).toMatch(/<meta name="description" content="[^"]{20,}">/);
    expect(html).not.toContain(`${SITE}//`);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]);
    expect(ld['@graph'].length).toBeGreaterThan(1);
    const md = html.match(/<link rel="alternate" type="text\/markdown" title="Markdown" href="([^"]+)">/)?.[1];
    expect(md && files.includes(md)).toBe(true);
    const og = html.match(/<meta property="og:image" content="([^"]+)">/)![1];
    expect(files.includes(og.replace(SITE, ''))).toBe(true);
  });

  test('every internal link and image exists', async () => {
    const html = await read(file);
    for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) expect(exists(href), href).toBe(true);
    for (const [, href] of html.matchAll(/(?:href|src)="https:\/\/www\.varunsrinivasan\.com(\/[^"]*)"/g)) expect(exists(href), href).toBe(true);
  });

  test('links to other sites open in a new tab, links within the site do not', async () => {
    for (const [a, href] of (await read(file)).matchAll(/<a\s[^>]*href="([^"]*)"[^>]*>/g)) {
      const external = /^https?:/.test(href) && !/^https?:\/\/(www\.)?varunsrinivasan\.com(\/|$)/.test(href);
      expect(a.includes('target="_blank"'), a).toBe(external);
      expect(a.includes('rel="noopener"'), a).toBe(external);
    }
  });

  test('every image has alt text and a size', async () => {
    for (const [img] of (await read(file)).matchAll(/<img [^>]+>/g)) {
      expect(img).toMatch(/alt="[^"]{10,}"/);
      expect(img).toMatch(/width="\d+" height="\d+"/);
    }
  });

  test('no client JavaScript', async () => {
    const scripts = [...(await read(file)).matchAll(/<script(?: type="([^"]*)")?/g)].map((m) => m[1]);
    expect(scripts.every((t) => t === 'application/ld+json' || t === 'speculationrules')).toBe(true);
  });
});

test('sitemap lists only pages that exist', async () => {
  const locs = [...(await read('/sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs.length).toBe(pages.length);
  for (const loc of locs) expect(exists(loc.replace(SITE, '')), loc).toBe(true);
});

test('llms.txt links to a Markdown copy of every essay', async () => {
  const llms = await read('/llms.txt');
  const essays = pages.filter((p) => /^\/\d{4}\//.test(p));
  for (const e of essays) expect(llms).toContain(`${SITE}${urlPath(e)}.md`);
});

test('llms.txt and llms-full.txt describe the site in its own words', async () => {
  const bio = words((await read('/index.html')).match(/<div class="bio">([\s\S]*?)<\/div>/)![1]);
  for (const f of ['/llms.txt', '/llms-full.txt']) expect(words(renderMarkdown(await read(f))), f).toStartWith(`Varun Srinivasan${f === '/llms.txt' ? '' : ': all essays'} ${bio} `);
  const llms = words(renderMarkdown(await read('/llms.txt')));
  for (const [name, title] of [['readings', 'Readings'], ['bookshelf', 'Bookshelf']]) {
    const intro = words((await read(`/${name}.html`)).match(/<div class="intro">([\s\S]*?)<\/div>/)![1]);
    expect(llms).toContain(`${title} : ${intro}`);
  }
});

test('search, feed and structured data descriptions are the first paragraph of the home page bio', async () => {
  const html = await read('/index.html');
  // Link tags go without leaving a space, so "<a>Tempo</a>." reads "Tempo.".
  const lead = words(html.match(/<div class="bio">\s*<p>([\s\S]*?)<\/p>/)![1].replace(/<\/?a\b[^>]*>/g, ''));
  for (const attr of ['name="description"', 'property="og:description"']) expect(words(html.match(new RegExp(`<meta ${attr} content="([^"]+)">`))![1])).toBe(lead);
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1])['@graph'];
  for (const type of ['Person', 'ProfilePage']) expect(words(graph.find((n: any) => n['@type'] === type).description)).toBe(lead);
  expect(words((await read('/atom.xml')).match(/<subtitle>([^<]+)<\/subtitle>/)![1])).toBe(lead);
  expect(words(JSON.parse(await read('/feed.json')).description)).toBe(lead);
});

test('feeds keep the old entry IDs', async () => {
  const atom = await read('/atom.xml');
  expect(atom).toContain(`<id>${SITE}//2024/04/28/the-goldilocks-consensus-problem</id>`);
  const json = JSON.parse(await read('/feed.json'));
  expect(json.items.find((i: any) => i.url.endsWith('crypto-moats')).id).toBe(`${SITE}//2020/09/29/crypto-moats`);
});

test('robots.txt allows everyone and names the sitemap', async () => {
  const robots = await read('/robots.txt');
  expect(robots).not.toMatch(/Disallow:\s*\//);
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});

test('pages stay small', async () => {
  for (const p of pages) expect((await Bun.file(DIST + p).size) / 1024, p).toBeLessThan(40);
});
