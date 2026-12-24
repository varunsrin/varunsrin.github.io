// Pure URL logic, kept apart from the Worker so it can be unit tested.

export const CANONICAL_HOST = 'www.varunsrinivasan.com';

// Pages that no longer exist on their own. All writing is listed on the home page.
const LEGACY: Record<string, string> = {
  '/writings': '/',
  '/writings.md': '/index.md',
  '/writing': '/',
  '/search': '/',
  '/tags': '/',
  '/about': '/',
  '/rss.xml': '/atom.xml',
  '/feed.xml': '/atom.xml',
  '/feed': '/atom.xml',
  '/rss': '/atom.xml',
  '/sitemap-index.xml': '/sitemap.xml',
};

/** The canonical path for a request path, or null if it is already canonical. */
export function canonicalPath(path: string): string | null {
  let p = path.replace(/\/{2,}/g, '/');
  if (p.length > 1 && p.endsWith('/')) p = p.replace(/\/+$/, '') || '/';
  if (p.endsWith('/index.html')) p = p.slice(0, -'index.html'.length) || '/';
  if (p.endsWith('.html')) p = p.slice(0, -'.html'.length);
  if (p.endsWith('/index')) p = p.slice(0, -'/index'.length) || '/';
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  if (LEGACY[p]) p = LEGACY[p];
  else if (p.startsWith('/tag/')) p = '/';
  return p === path ? null : p;
}

/** True when the client prefers Markdown over HTML, e.g. `Accept: text/markdown` or `text/markdown, text/html;q=0.5`. */
export function wantsMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  const q = (type: string) => {
    for (const part of accept.split(',')) {
      const [t, ...params] = part.trim().split(';');
      if (t.trim().toLowerCase() !== type) continue;
      const qp = params.find((x) => /^\s*q\s*=/i.test(x));
      if (!qp) return 1;
      const value = Number(qp.split('=')[1]);
      return value >= 0 && value <= 1 ? value : 0;
    }
    return -1;
  };
  const md = Math.max(q('text/markdown'), q('text/x-markdown'));
  // An explicit type takes precedence over text/* and */* for the same representation.
  const html = ['text/html', 'text/*', '*/*'].map(q).find((value) => value >= 0) ?? 0;
  return md > 0 && md >= html;
}
