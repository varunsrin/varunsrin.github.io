// Runs in front of the static files on Cloudflare. It does three things:
// 1. Sends every old or variant URL to its one canonical address with a single permanent (301) redirect.
// 2. Serves the Markdown copy of a page to clients that ask for text/markdown (AI agents and tools).
// 3. Adds headers that point crawlers from each page to its Markdown copy and back.

interface Env {
  ASSETS: { fetch(input: Request | URL | string, init?: RequestInit): Promise<Response> };
}

import { CANONICAL_HOST, canonicalPath, wantsMarkdown } from './routing';

const isPage = (path: string) => !/\.[a-z0-9]+$/i.test(path);
const markdownPath = (path: string) => (path === '/' ? '/index.md' : `${path}.md`);

function redirect(url: URL) {
  return new Response(null, { status: 301, headers: { Location: url.toString(), 'Cache-Control': 'public, max-age=86400' } });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // One host, one scheme. (The workers.dev preview host is left alone.)
    // cf-visitor tells us the scheme the visitor actually used (local dev sees plain http everywhere).
    const plainHttp = (request.headers.get('cf-visitor') ?? '').includes('"http"');
    if (url.hostname === 'varunsrinivasan.com' || (url.hostname === CANONICAL_HOST && plainHttp)) {
      url.hostname = CANONICAL_HOST;
      url.protocol = 'https:';
      url.pathname = canonicalPath(url.pathname) ?? url.pathname;
      return redirect(url);
    }

    const canonical = canonicalPath(url.pathname);
    if (canonical !== null) {
      url.pathname = canonical;
      return redirect(url);
    }

    const path = url.pathname;
    // Copies of the site on other hosts (the workers.dev preview) stay out of search indexes.
    const offHost = url.hostname !== CANONICAL_HOST && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1';
    const keepOffIndex = (res: Response) => {
      if (!offHost) return res;
      const out = new Response(res.body, res);
      out.headers.set('X-Robots-Tag', 'noindex');
      return out;
    };
    if (path === '/404') {
      const page = await env.ASSETS.fetch(new URL('/404.html', url));
      return new Response(page.body, { status: 404, headers: page.headers });
    }
    const origin = `https://${CANONICAL_HOST}`;

    if (isPage(path) && wantsMarkdown(request.headers.get('Accept'))) {
      const md = await env.ASSETS.fetch(new URL(markdownPath(path), url));
      if (md.ok) return keepOffIndex(markdownResponse(md, origin + path));
    }

    if (path.endsWith('.md')) {
      const md = await env.ASSETS.fetch(request);
      const page = path === '/index.md' ? '/' : path.slice(0, -3);
      if (md.ok) return keepOffIndex(markdownResponse(md, origin + page));
      const notFound = await env.ASSETS.fetch(new URL('/404.html', url));
      return new Response(notFound.body, { status: 404, headers: notFound.headers });
    }

    const res = keepOffIndex(await env.ASSETS.fetch(request));
    if (!isPage(path) || !(res.headers.get('Content-Type') ?? '').includes('text/html')) return res;
    const out = new Response(res.body, res);
    if (res.ok) out.headers.append('Link', `<${origin}${markdownPath(path)}>; rel="alternate"; type="text/markdown"`);
    out.headers.append('Vary', 'Accept');
    return out;
  },
};

function markdownResponse(res: Response, canonicalUrl: string) {
  const out = new Response(res.body, res);
  out.headers.set('Content-Type', 'text/markdown; charset=utf-8');
  // The HTML page is the canonical version, so search engines don't index the copy separately.
  out.headers.set('Link', `<${canonicalUrl}>; rel="canonical"`);
  out.headers.set('Vary', 'Accept');
  out.headers.set('Access-Control-Allow-Origin', '*');
  return out;
}
