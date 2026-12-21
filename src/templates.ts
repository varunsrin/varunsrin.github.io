// HTML for every page. Plain template strings: what you see here is exactly what ships.
import { escapeAttr, escapeHtml, type Essay, type Page } from './content';
import { AUTHOR, NAV, SITE, SITE_DESCRIPTION, SITE_NAME, THEME } from './site';

const CSS = (await Bun.file(new URL('style.css', import.meta.url)).text()).replace(/\n/g, '');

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
  image: AUTHOR.image,
  sameAs: AUTHOR.sameAs,
  worksFor: { '@type': 'Organization', name: AUTHOR.worksFor.name, url: AUTHOR.worksFor.url },
  knowsAbout: AUTHOR.knowsAbout,
};
const WEBSITE = { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: SITE_NAME, publisher: { '@id': PERSON['@id'] }, inLanguage: 'en' };

type Layout = {
  title: string; // full <title>
  heading?: string; // og:title if different from <title>
  description: string;
  path: string;
  bodyClass: string;
  main: string;
  graph: object[]; // JSON-LD nodes for this page
  ogImage: string; // site-relative path
  markdown?: string; // site-relative path of this page's Markdown copy
  article?: { published: string; modified: string; tags: string[] };
  noindex?: boolean; // the 404 page
  extraHead?: string;
};

function header(path: string, home = false) {
  const links = NAV.map((n) => `<a href="${n.href}"${n.href === path ? ' aria-current="page"' : ''}>${n.label}</a>`).join('');
  const name = home ? `<h1 class="name">${SITE_NAME}</h1>` : `<p class="name"><a href="/">${SITE_NAME}</a></p>`;
  return `<header>${name}<nav aria-label="Site">${links}</nav></header>`;
}

function footer(markdown?: string) {
  const md = markdown ? `<a href="${markdown}" type="text/markdown">Markdown</a>` : '';
  return `<footer class="foot"><span>© ${AUTHOR.name}</span><a href="/writings">All writing</a><a href="/atom.xml" type="application/atom+xml">Feed</a>${md}<a href="/llms.txt">llms.txt</a></footer>`;
}

export function layout(o: Layout) {
  const url = SITE + (o.path === '/' ? '/' : o.path);
  const og = SITE + o.ogImage;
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
<link rel="preload" href="/fonts/source-serif-4.woff2" as="font" type="font/woff2" crossorigin>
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
<meta property="og:image:alt" content="${escapeAttr(o.heading ?? o.title)}">
<meta property="og:locale" content="en_US">
${article}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@varunsrin">
<meta name="twitter:creator" content="@varunsrin">
<meta name="twitter:image:alt" content="${escapeAttr(o.heading ?? o.title)}">
${AUTHOR.sameAs.map((u) => `<link rel="me" href="${u}">`).join('\n')}
${o.extraHead ?? ''}
<script type="application/ld+json">${ld({ '@context': 'https://schema.org', '@graph': [WEBSITE, PERSON, ...o.graph] })}</script>
<script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":["/*.md","/*.txt","/*.xml","/*.json"]}}]},"eagerness":"moderate"}]}</script>
<style>${CSS}</style>
</head>
<body class="${o.bodyClass}"><div class="wrap">${header(o.path, o.bodyClass === 'home')}<main>${o.main}</main>${footer(o.markdown)}</div></body>
</html>
`;
}

const breadcrumbs = (items: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
});

export function essayPage(e: Essay, all: Essay[]) {
  const modified = e.updated ?? e.date;
  const more = all.filter((x) => x.slug !== e.slug).map((x) => `<li><a href="${x.path}">${escapeHtml(x.title)}</a><span class="d">${year(x)}</span></li>`).join('');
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
    main: `<article><h1 class="pt">${escapeHtml(e.title)}</h1><p class="pd"><a href="/" rel="author">${AUTHOR.name}</a> · <time datetime="${e.date}">${longDate(e.date)}</time>${updated}</p><div class="body">${e.html}</div></article><nav class="more" aria-label="More writing"><h2 class="sec">More writing</h2><ul class="posts">${more}</ul></nav>`,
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
      breadcrumbs([['Home', '/'], ['Writing', '/writings'], [e.title, e.path]]),
    ],
  });
}

const year = (e: Essay) => e.date.slice(0, 4);

export function homePage(bio: Page, essays: Essay[]) {
  const list = essays.map((e) => `<li><a href="${e.path}">${escapeHtml(e.title)}</a><span class="d">${year(e)}</span></li>`).join('');
  return layout({
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    path: '/',
    bodyClass: 'home',
    ogImage: '/og/index.png',
    markdown: '/index.md',
    main: `<div class="bio">${bio.html}</div><h2 class="sec">Writing</h2><ul class="posts">${list}</ul>`,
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

export function writingsPage(essays: Essay[]) {
  const list = essays
    .map((e) => `<li><div><a href="${e.path}">${escapeHtml(e.title)}</a><p>${escapeHtml(e.description)}</p></div><time class="d" datetime="${e.date}">${year(e)}</time></li>`)
    .join('');
  const description = `Essays by ${AUTHOR.name} on distributed systems, decentralized social networks, crypto, security and startups.`;
  return layout({
    title: `Writing · ${SITE_NAME}`,
    heading: 'Writing',
    description,
    path: '/writings',
    bodyClass: 'writings',
    ogImage: '/og/writings.png',
    markdown: '/writings.md',
    main: `<h1 class="sec">Writing</h1><ul class="posts">${list}</ul>`,
    graph: [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE}/writings#page`,
        url: `${SITE}/writings`,
        name: 'Writing',
        description,
        isPartOf: { '@id': WEBSITE['@id'] },
        author: { '@id': PERSON['@id'] },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: essays.map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: e.url, name: e.title })),
        },
      },
      breadcrumbs([['Home', '/'], ['Writing', '/writings']]),
    ],
  });
}

export function listPage(p: Page, description: string) {
  const path = `/${p.name}`;
  return layout({
    title: `${p.title} · ${SITE_NAME}`,
    heading: p.title,
    description,
    path,
    bodyClass: p.name,
    ogImage: `/og/${p.name}.png`,
    markdown: `${path}.md`,
    main: `<h1 class="sec">${escapeHtml(p.title)}</h1><div class="lists">${p.html}</div>`,
    graph: [
      { '@type': 'CollectionPage', '@id': `${SITE}${path}#page`, url: SITE + path, name: p.title, description, isPartOf: { '@id': WEBSITE['@id'] }, author: { '@id': PERSON['@id'] } },
      breadcrumbs([['Home', '/'], [p.title, path]]),
    ],
  });
}

export function notFoundPage(essays: Essay[]) {
  const list = essays.map((e) => `<li><a href="${e.path}">${escapeHtml(e.title)}</a><span class="d">${year(e)}</span></li>`).join('');
  return layout({
    title: `Page not found · ${SITE_NAME}`,
    description: 'This page does not exist.',
    path: '/404',
    bodyClass: 'notfound',
    ogImage: '/og/index.png',
    main: `<h1 class="pt">Page not found</h1><p class="pd">Sorry, we've misplaced that URL or it's pointing to something that doesn't exist.</p><h2 class="sec">Writing</h2><ul class="posts">${list}</ul>`,
    graph: [],
    noindex: true,
  });
}
