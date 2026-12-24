// HTML for every page. Plain template strings: what you see here is exactly what ships.
import { escapeAttr, escapeHtml, SITE_DESCRIPTION, type Essay, type Page } from './content';
import { AUTHOR, NAV, SITE, SITE_NAME, THEME } from './site';

// Inline only the styles this page uses so the first render needs no stylesheet request.
const css = async (name: string) =>
  (await Bun.file(new URL(`${name}.css`, import.meta.url)).text()).replace(/\/\*[^]*?\*\/|\n/g, '');
const [shared, home, posts, lists, essay, tables] = await Promise.all(
  ['style', 'home', 'posts', 'lists', 'essay', 'tables'].map(css),
);
const styles = { home: posts + home, readings: lists, bookshelf: lists, post: posts + essay, notfound: posts + essay };

// Dates are published as midnight UTC, the same as the old site and the feeds.
export const stamp = (iso: string) => `${iso}T00:00:00+00:00`;

export const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

// JSON-LD that can sit inside a <script> tag safely.
const ld = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

export const PERSON = {
  '@type': 'Person',
  '@id': `${SITE}/#person`,
  name: AUTHOR.name,
  url: AUTHOR.url,
  description: SITE_DESCRIPTION,
  image: AUTHOR.image,
  sameAs: AUTHOR.sameAs,
};
const WEBSITE = { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: SITE_NAME, publisher: { '@id': PERSON['@id'] }, inLanguage: 'en' };

type Layout = {
  title: string; // full <title>
  heading?: string; // og:title if different from <title>
  description: string;
  path: string;
  bodyClass: keyof typeof styles;
  main: string;
  graph: object[]; // JSON-LD nodes for this page
  ogImage: string; // site-relative path
  markdown?: string; // site-relative path of this page's Markdown copy
  article?: { published: string; modified: string; tags: string[] };
  noindex?: boolean; // the 404 page
  extraHead?: string;
};

function header(path: string) {
  const links = NAV.map((n) => `<a href="${n.href}"${n.href === path ? ' aria-current="page"' : ''}>${n.label}</a>`).join('');
  return `<header><nav class="site" aria-label="Site">${links}</nav></header>`;
}

function footer(markdown?: string) {
  const md = markdown ? `<a href="${markdown}" type="text/markdown">Markdown</a>` : '';
  return `<footer class="foot"><a href="/atom.xml" type="application/atom+xml">Feed</a>${md}<a href="/llms.txt">llms.txt</a></footer>`;
}

// Links to other sites open in a new tab. Done here rather than in the Markdown renderer so the feeds stay plain.
const externalLinksInNewTab = (html: string) =>
  html.replace(/<a (?=href="(https?:\/\/[^"]*)")/g, (tag, href) =>
    new URL(href).hostname.replace(/^www\./, '') === new URL(SITE).hostname.replace(/^www\./, '') ? tag : '<a target="_blank" rel="noopener" ',
  );

export function layout(o: Layout) {
  const url = SITE + o.path;
  const og = SITE + o.ogImage;
  const imageAlt = o.path === '/' ? `${SITE_NAME} — ${o.description}` : o.heading ?? o.title;
  const article = o.article
    ? `<meta property="article:published_time" content="${stamp(o.article.published)}"><meta property="article:modified_time" content="${stamp(o.article.modified)}"><meta property="article:author" content="${AUTHOR.url}">${o.article.tags.map((t) => `<meta property="article:tag" content="${escapeAttr(t)}">`).join('')}`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(o.title)}</title>
<meta name="description" content="${escapeAttr(o.description)}">
<meta name="author" content="${AUTHOR.name}">
<meta name="robots" content="${o.noindex ? 'noindex' : 'index,follow,max-image-preview:large,max-snippet:-1'}">
${o.noindex ? '' : `<link rel="canonical" href="${url}">\n`}
<meta name="theme-color" content="${THEME}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="alternate" type="application/atom+xml" title="${SITE_NAME}" href="/atom.xml">
<link rel="alternate" type="application/feed+json" title="${SITE_NAME}" href="/feed.json">
${o.markdown ? `<link rel="alternate" type="text/markdown" title="Markdown" href="${o.markdown}">\n` : ''}<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:type" content="${o.article ? 'article' : 'website'}">
<meta property="og:title" content="${escapeAttr(o.heading ?? o.title)}">
<meta property="og:description" content="${escapeAttr(o.description)}">
${o.noindex ? '' : `<meta property="og:url" content="${url}">\n`}
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escapeAttr(imageAlt)}">
<meta property="og:locale" content="en_US">
${article}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@varunsrin">
<meta name="twitter:creator" content="@varunsrin">
<meta name="twitter:image:alt" content="${escapeAttr(imageAlt)}">
${AUTHOR.sameAs.map((u) => `<link rel="me" href="${u}">`).join('\n')}
${o.extraHead ?? ''}
<script type="application/ld+json">${ld({ '@context': 'https://schema.org', '@graph': [WEBSITE, PERSON, ...o.graph] })}</script>
<script type="speculationrules">{"prerender":[{"where":{"selector_matches":"nav.site a, .posts a"},"eagerness":"moderate"}]}</script>
<style>${shared}${styles[o.bodyClass]}${o.main.includes('<table>') ? tables : ''}</style>
</head>
<body class="${o.bodyClass}">${header(o.path)}<main>${externalLinksInNewTab(o.main)}</main>${footer(o.markdown)}</body>
</html>
`;
}

const breadcrumbs = (items: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
});

export function essayPage(e: Essay, all: Essay[]) {
  const modified = e.updated ?? e.date;
  // Citation tags help reference managers and research agents attribute the essay correctly.
  const citation = `<meta name="citation_title" content="${escapeAttr(e.title)}"><meta name="citation_author" content="${AUTHOR.name}"><meta name="citation_publication_date" content="${e.date.replaceAll('-', '/')}"><meta name="citation_public_url" content="${e.url}">`;
  const updated = e.updated ? ` · Updated <time datetime="${e.updated}">${longDate(e.updated)}</time>` : '';
  return layout({
    title: `${e.title} · ${SITE_NAME}`,
    heading: e.title,
    description: e.description,
    path: e.path,
    bodyClass: 'post',
    ogImage: `/og${e.path}.png`,
    markdown: `${e.path}.md`,
    article: { published: e.date, modified, tags: e.tags },
    extraHead: citation,
    main: `<article><h1 class="pt">${escapeHtml(e.title)}</h1><p class="pd"><a href="/" rel="author">${AUTHOR.name}</a> · <time datetime="${e.date}">${longDate(e.date)}</time>${updated}</p><div class="body">${e.html}</div></article><nav class="more" aria-label="More writing"><h2>More writing</h2>${essayList(all.filter((x) => x.slug !== e.slug))}</nav>`,
    graph: [
      {
        '@type': 'BlogPosting',
        '@id': `${e.url}#article`,
        headline: e.title,
        description: e.description,
        url: e.url,
        mainEntityOfPage: e.url,
        datePublished: stamp(e.date),
        dateModified: stamp(modified),
        author: { '@id': PERSON['@id'] },
        publisher: { '@id': PERSON['@id'] },
        isPartOf: { '@id': WEBSITE['@id'] },
        image: [`${SITE}/og${e.path}.png`, ...(e.image ? [SITE + e.image] : [])],
        keywords: e.tags,
        wordCount: e.words,
        inLanguage: 'en',
        encoding: { '@type': 'MediaObject', encodingFormat: 'text/markdown', contentUrl: `${e.url}.md` },
      },
      breadcrumbs([['Home', '/'], [e.title, e.path]]),
    ],
  });
}

export const monthYear = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' });

// Titles on the left, dates on the right, a dotted line between them.
const essayList = (essays: Essay[]) =>
  `<ul class="posts">${essays.map((e) => `<li><a href="${e.path}">${escapeHtml(e.title)}</a><time datetime="${e.date}">${monthYear(e.date)}</time></li>`).join('')}</ul>`;

export function homePage(bio: Page, essays: Essay[]) {
  return layout({
    title: `${SITE_NAME} · Essays on engineering, startups and crypto`,
    heading: SITE_NAME,
    description: SITE_DESCRIPTION,
    path: '/',
    bodyClass: 'home',
    ogImage: '/og/index.png',
    markdown: '/index.md',
    main: `<h1 class="name">${SITE_NAME}</h1><div class="bio">${bio.html}</div><h2 class="sr-only">Writing</h2>${essayList(essays)}`,
    graph: [
      {
        '@type': 'ProfilePage',
        '@id': `${SITE}/#profile`,
        url: `${SITE}/`,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        mainEntity: { '@id': PERSON['@id'] },
        isPartOf: { '@id': WEBSITE['@id'] },
      },
      {
        '@type': 'ItemList',
        name: 'Writing',
        itemListElement: essays.map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: e.url, name: e.title })),
      },
    ],
  });
}

// The Markdown is an intro followed by "## Group" lists. Each group becomes a section so it can be placed as a block.
function groups(html: string) {
  const [intro, ...sections] = html.split(/(?=<h2[ >])/);
  return { intro, sections: sections.map((s) => `<section>${s.trim()}</section>`) };
}

const readingsBody = (sections: string[]) => `<div class="grid">${sections.join('')}</div>`;

// Non-fiction on the left, fiction on the right: any group whose heading ends in "Fiction" goes right.
function bookshelfBody(sections: string[]) {
  const isFiction = (s: string) => /Fiction(?:<\/a>)?<\/h2>/.test(s);
  return `<div class="shelf"><div>${sections.filter((s) => !isFiction(s)).join('')}</div><div>${sections.filter(isFiction).join('')}</div></div>`;
}

export function listPage(p: Page, description: string) {
  const path = `/${p.name}`;
  const { intro, sections } = groups(p.html);
  const body = p.name === 'bookshelf' ? bookshelfBody(sections) : readingsBody(sections);
  return layout({
    title: `${p.title} · ${SITE_NAME}`,
    heading: p.title,
    description,
    path,
    bodyClass: p.name === 'bookshelf' ? 'bookshelf' : 'readings',
    ogImage: `/og/${p.name}.png`,
    markdown: `${path}.md`,
    main: `<h1 class="sr-only">${escapeHtml(p.title)}</h1><div class="intro">${intro}</div>${body}`,
    graph: [
      { '@type': 'CollectionPage', '@id': `${SITE}${path}#page`, url: SITE + path, name: p.title, description, isPartOf: { '@id': WEBSITE['@id'] }, author: { '@id': PERSON['@id'] } },
      breadcrumbs([['Home', '/'], [p.title, path]]),
    ],
  });
}

export function notFoundPage(essays: Essay[]) {
  return layout({
    title: `Page not found · ${SITE_NAME}`,
    description: 'This page does not exist.',
    path: '/404',
    bodyClass: 'notfound',
    ogImage: '/og/index.png',
    main: `<h1 class="pt">Page not found</h1><p class="pd">Sorry, we've misplaced that URL or it's pointing to something that doesn't exist.</p><div class="more"><h2>Writing</h2>${essayList(essays)}</div>`,
    graph: [],
    noindex: true,
  });
}
